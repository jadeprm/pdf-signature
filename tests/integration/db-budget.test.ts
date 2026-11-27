import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { eq, sql } from "drizzle-orm";
import { closeDb, getDb } from "@/db";
import {
  auditEvents,
  auditSummaries,
  documents,
  fields,
  rateLimits,
  recipients,
  sessions,
  users,
  verifications,
} from "@/db/schema";
import { runDailyMaintenance } from "@/lib/cron/maintenance";
import { makeObjectKey, putObjectBytes } from "@/lib/storage/r2";

describe("Section 10 — Hard Database Budget enforcement & 100-doc benchmark", () => {
  const createdUsers: string[] = [];

  beforeAll(() => {
    process.env.DATABASE_URL =
      process.env.DATABASE_URL || "postgres://localhost:5432/pdf_sign_test";
    process.env.DB_DRIVER = "pg";
    process.env.EMAIL_TRANSPORT = "stub";
  });

  afterAll(async () => {
    const db = getDb();
    for (const uid of createdUsers) {
      await db.delete(auditSummaries).where(eq(auditSummaries.ownerId, uid));
      await db.delete(users).where(eq(users.id, uid));
    }
    await closeDb();
  });

  it("has ZERO bytea columns and NO unconstrained text column accepting > 10 KB for payloads", async () => {
    const db = getDb();

    // 1. Assert ZERO bytea columns in public schema
    const byteaRes = await db.execute(sql`
      SELECT table_name, column_name
      FROM information_schema.columns
      WHERE table_schema = 'public' AND data_type = 'bytea'
    `);
    expect(byteaRes.rows).toEqual([]);

    // 2. Assert no character varying column has max length > 10240 (10 KB)
    const oversizedVarchar = await db.execute(sql`
      SELECT table_name, column_name, character_maximum_length
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND character_maximum_length IS NOT NULL
        AND character_maximum_length > 10240
    `);
    expect(oversizedVarchar.rows).toEqual([]);

    // 3. Runtime enforcement: inserting > 10 KB into message, field value_text, or audit meta MUST fail!
    const uid = `usr_cap_${crypto.randomBytes(5).toString("hex")}`;
    await db.insert(users).values({
      id: uid,
      name: "Budget Guard",
      email: `${uid}@example.com`,
      emailVerified: true,
    });
    createdUsers.push(uid);

    const bigPayload = "A".repeat(10 * 1024 + 64);

    // documents.message > 1000 chars rejected
    await expect(
      db.insert(documents).values({
        id: `doc_big_${crypto.randomBytes(4).toString("hex")}`,
        ownerId: uid,
        title: "Oversized message test",
        message: bigPayload,
        originalKey: "originals/x/a.pdf",
        originalSizeBytes: 1024,
        originalSha256: "a".repeat(64),
        pageCount: 1,
        expiresAt: new Date(Date.now() + 86400_000),
      })
    ).rejects.toThrow();

    // Create valid doc to test audit_events.meta > 1 KB & fields.value_text > 10 KB / data URL
    const docId = `doc_ok_${crypto.randomBytes(4).toString("hex")}`;
    const recId = `rec_ok_${crypto.randomBytes(4).toString("hex")}`;
    await db.insert(documents).values({
      id: docId,
      ownerId: uid,
      title: "Valid doc",
      message: "ok",
      originalKey: "originals/x/ok.pdf",
      originalSizeBytes: 1024,
      originalSha256: "b".repeat(64),
      pageCount: 1,
      expiresAt: new Date(Date.now() + 86400_000),
    });
    await db.insert(recipients).values({
      id: recId,
      documentId: docId,
      name: "Rec",
      email: "rec@example.com",
      role: "signer",
    });

    // audit_events.meta > 1 KB rejected by CHECK constraint
    await expect(
      db.insert(auditEvents).values({
        id: `aud_big_${crypto.randomBytes(4).toString("hex")}`,
        documentId: docId,
        eventType: "created",
        meta: { huge: bigPayload },
      })
    ).rejects.toThrow();

    // fields.value_text storing data URL rejected by CHECK constraint
    await expect(
      db.insert(fields).values({
        id: `fld_dataurl_${crypto.randomBytes(4).toString("hex")}`,
        documentId: docId,
        recipientId: recId,
        kind: "signature",
        page: 1,
        x: 0.1,
        y: 0.1,
        w: 0.2,
        h: 0.1,
        valueText: "data:image/png;base64,iVBORw0KGgo=",
      })
    ).rejects.toThrow();

    // fields.value_text > 10 KB rejected
    await expect(
      db.insert(fields).values({
        id: `fld_big_${crypto.randomBytes(4).toString("hex")}`,
        documentId: docId,
        recipientId: recId,
        kind: "text",
        page: 1,
        x: 0.1,
        y: 0.1,
        w: 0.2,
        h: 0.1,
        valueText: bigPayload,
      })
    ).rejects.toThrow();
  });

  it("daily maintenance cron purges old rate limits, expired tokens/sessions, and archives expired docs", async () => {
    const db = getDb();
    const uid = `usr_cron_${crypto.randomBytes(5).toString("hex")}`;
    await db.insert(users).values({
      id: uid,
      name: "Cron Owner",
      email: `${uid}@example.com`,
      emailVerified: true,
    });
    createdUsers.push(uid);

    const past60h = new Date(Date.now() - 60 * 60 * 60 * 1000);
    const past35d = new Date(Date.now() - 35 * 24 * 60 * 60 * 1000);

    // Seed stale rate limit (>48h), expired session, expired verification
    const rlKey = `cron_test:${uid}`;
    await db.insert(rateLimits).values({
      key: rlKey,
      count: 3,
      windowStart: past60h,
      expiresAt: past60h,
    });
    await db.insert(sessions).values({
      id: `ses_exp_${uid}`,
      token: `tok_exp_${uid}`,
      userId: uid,
      expiresAt: past60h,
    });
    await db.insert(verifications).values({
      id: `ver_exp_${uid}`,
      identifier: `${uid}@example.com`,
      value: "expired-magic",
      expiresAt: past60h,
    });

    // Seed completed document past 30-day retention with an R2 object
    const origKey = makeObjectKey("originals", uid, "pdf");
    await putObjectBytes(origKey, new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]), "application/pdf");

    const oldDocId = `doc_old_${crypto.randomBytes(4).toString("hex")}`;
    await db.insert(documents).values({
      id: oldDocId,
      ownerId: uid,
      title: "Completed 35 days ago",
      message: "done",
      status: "completed",
      originalKey: origKey,
      originalSizeBytes: 5,
      originalSha256: "c".repeat(64),
      finalSha256: "d".repeat(64),
      pageCount: 1,
      expiresAt: past35d,
      completedAt: past35d,
      createdAt: past35d,
      updatedAt: past35d,
    });
    await db.insert(recipients).values({
      id: `rec_old_${crypto.randomBytes(4).toString("hex")}`,
      documentId: oldDocId,
      name: "Old Signer",
      email: "old@example.com",
      role: "signer",
      status: "signed",
      actedAt: past35d,
    });

    const summary = await runDailyMaintenance();
    expect(summary.rateLimitsDeleted).toBeGreaterThanOrEqual(1);
    expect(summary.sessionsDeleted).toBeGreaterThanOrEqual(1);
    expect(summary.verificationsDeleted).toBeGreaterThanOrEqual(1);
    expect(summary.documentsPurged).toBeGreaterThanOrEqual(1);
    expect(summary.r2ObjectsDeleted).toBeGreaterThanOrEqual(1);

    // Document row is gone, compact 1-row audit_summary exists for 1 year
    const remaining = await db
      .select()
      .from(documents)
      .where(eq(documents.id, oldDocId));
    expect(remaining).toHaveLength(0);

    const archived = await db
      .select()
      .from(auditSummaries)
      .where(eq(auditSummaries.documentId, oldDocId));
    expect(archived).toHaveLength(1);
    expect(archived[0].originalSha256).toBe("c".repeat(64));
  });

  it("measures exact Postgres storage bytes per full document across 100 documents", async () => {
    const db = getDb();
    const uid = `usr_bench_${crypto.randomBytes(5).toString("hex")}`;
    await db.insert(users).values({
      id: uid,
      name: "Benchmark User",
      email: `${uid}@example.com`,
      emailVerified: true,
    });
    createdUsers.push(uid);

    const measureTotal = async () => {
      const res = await db.execute(sql`
        SELECT (
          pg_total_relation_size('documents') +
          pg_total_relation_size('recipients') +
          pg_total_relation_size('fields') +
          pg_total_relation_size('audit_events')
        )::bigint AS total_bytes
      `);
      return Number(
        (res.rows[0] as { total_bytes?: string | number }).total_bytes || 0
      );
    };

    const beforeBytes = await measureTotal();
    const docIds: string[] = [];

    for (let i = 0; i < 100; i++) {
      const docId = `doc_b_${i}_${crypto.randomBytes(4).toString("hex")}`;
      docIds.push(docId);
      const r1 = `rec_b1_${i}_${crypto.randomBytes(3).toString("hex")}`;
      const r2 = `rec_b2_${i}_${crypto.randomBytes(3).toString("hex")}`;
      const now = new Date();

      await db.insert(documents).values({
        id: docId,
        ownerId: uid,
        title: `สัญญาจ้างบริการฉบับที่ ${i + 1}`,
        message: "กรุณาตรวจสอบรายละเอียดและลงนามภายใน 14 วันครับ",
        status: "completed",
        orderMode: "sequential",
        originalKey: `originals/${uid}/${docId}.pdf`,
        originalSizeBytes: 245000,
        originalSha256: crypto.randomBytes(32).toString("hex"),
        finalKey: `finals/${docId}/final.pdf`,
        finalSizeBytes: 262000,
        finalSha256: crypto.randomBytes(32).toString("hex"),
        pageCount: 3,
        expiresAt: new Date(now.getTime() + 14 * 86400_000),
        completedAt: now,
      });

      await db.insert(recipients).values([
        {
          id: r1,
          documentId: docId,
          name: "ผู้ลงนาม หนึ่ง",
          email: `signer${i}@example.com`,
          role: "signer",
          signingOrder: 1,
          status: "signed",
          viewedAt: now,
          actedAt: now,
          ip: "203.0.113.42",
          userAgent:
            "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15",
        },
        {
          id: r2,
          documentId: docId,
          name: "ผู้อนุมัติ สอง",
          email: `approver${i}@example.com`,
          role: "approver",
          signingOrder: 2,
          status: "approved",
          viewedAt: now,
          actedAt: now,
          ip: "198.51.100.77",
          userAgent:
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Chrome/131.0.0.0",
        },
      ]);

      await db.insert(fields).values([
        {
          id: `fld_b1_${i}_${crypto.randomBytes(3).toString("hex")}`,
          documentId: docId,
          recipientId: r1,
          kind: "signature",
          page: 1,
          x: 0.55,
          y: 0.72,
          w: 0.24,
          h: 0.08,
          valueKey: `signatures/${docId}/sig1.png`,
          valueSizeBytes: 18400,
          valueSha256: crypto.randomBytes(32).toString("hex"),
        },
        {
          id: `fld_b2_${i}_${crypto.randomBytes(3).toString("hex")}`,
          documentId: docId,
          recipientId: r1,
          kind: "date",
          page: 1,
          x: 0.55,
          y: 0.82,
          w: 0.2,
          h: 0.04,
          dateFormat: "th",
          valueText: "27 พ.ย. 2569",
        },
        {
          id: `fld_b3_${i}_${crypto.randomBytes(3).toString("hex")}`,
          documentId: docId,
          recipientId: r1,
          kind: "name",
          page: 1,
          x: 0.55,
          y: 0.87,
          w: 0.26,
          h: 0.04,
          valueText: "ผู้ลงนาม หนึ่ง",
        },
      ]);

      await db.insert(auditEvents).values([
        {
          id: `aud_b1_${i}_${crypto.randomBytes(3).toString("hex")}`,
          documentId: docId,
          eventType: "created",
          actorEmail: `${uid}@example.com`,
          ip: "203.0.113.1",
          meta: { pages: 3 },
        },
        {
          id: `aud_b2_${i}_${crypto.randomBytes(3).toString("hex")}`,
          documentId: docId,
          eventType: "sent",
          actorEmail: `${uid}@example.com`,
          ip: "203.0.113.1",
          meta: { sentCount: 1 },
        },
        {
          id: `aud_b3_${i}_${crypto.randomBytes(3).toString("hex")}`,
          documentId: docId,
          recipientId: r1,
          eventType: "signed",
          actorEmail: `signer${i}@example.com`,
          ip: "203.0.113.42",
          meta: { fieldsFilled: 3 },
        },
        {
          id: `aud_b4_${i}_${crypto.randomBytes(3).toString("hex")}`,
          documentId: docId,
          recipientId: r2,
          eventType: "approved",
          actorEmail: `approver${i}@example.com`,
          ip: "198.51.100.77",
          meta: { fieldsFilled: 0 },
        },
        {
          id: `aud_b5_${i}_${crypto.randomBytes(3).toString("hex")}`,
          documentId: docId,
          eventType: "completed",
          actorEmail: `${uid}@example.com`,
          meta: { pages: 4 },
        },
      ]);
    }

    // Measure actual row bytes (heap + index delta AND exact pg_column_size sum)
    const exactRowRes = await db.execute(sql`
      SELECT (
        (SELECT COALESCE(SUM(pg_column_size(d.*)), 0) FROM documents d WHERE d.owner_id = ${uid}) +
        (SELECT COALESCE(SUM(pg_column_size(r.*)), 0) FROM recipients r JOIN documents d ON r.document_id = d.id WHERE d.owner_id = ${uid}) +
        (SELECT COALESCE(SUM(pg_column_size(f.*)), 0) FROM fields f JOIN documents d ON f.document_id = d.id WHERE d.owner_id = ${uid}) +
        (SELECT COALESCE(SUM(pg_column_size(a.*)), 0) FROM audit_events a JOIN documents d ON a.document_id = d.id WHERE d.owner_id = ${uid})
      )::bigint AS row_bytes
    `);
    const rowBytes = Number(
      (exactRowRes.rows[0] as { row_bytes?: string | number }).row_bytes || 0
    );
    const afterBytes = await measureTotal();
    const relationDeltaBytes = Math.max(0, afterBytes - beforeBytes);
    const rowBytesPerDoc = Math.round(rowBytes / 100);
    const totalBytesPerDoc = Math.round(relationDeltaBytes / 100);

    console.log(
      `[DB_BENCHMARK_100_DOCS] raw_row_bytes_per_doc=${rowBytesPerDoc}B total_relation_with_indexes_per_doc=${totalBytesPerDoc}B (100 docs total=${relationDeltaBytes}B)`
    );

    // Every full document (1 doc + 2 recipients + 3 fields + 5 audit events) must stay well under 8 KB raw
    expect(rowBytesPerDoc).toBeGreaterThan(500);
    expect(rowBytesPerDoc).toBeLessThan(8192);
  });
});
