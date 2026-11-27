import crypto from "node:crypto";
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { eq } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import { closeDb, getDb } from "@/db";
import { abuseReports, documents, users } from "@/db/schema";
import {
  getAdminDbStats,
  submitAbuseReport,
} from "@/lib/security/abuse-service";

describe("Abuse auto-suspension and /admin/stats DB telemetry", () => {
  const createdUsers: string[] = [];
  const createdReports: string[] = [];

  beforeAll(() => {
    process.env.DATABASE_URL =
      process.env.DATABASE_URL || "postgres://localhost:5432/pdf_sign_test";
    process.env.DB_DRIVER = "pg";
  });

  afterAll(async () => {
    const db = getDb();
    for (const rid of createdReports) {
      await db.delete(abuseReports).where(eq(abuseReports.id, rid));
    }
    for (const uid of createdUsers) {
      await db.delete(users).where(eq(users.id, uid));
    }
    await closeDb();
  });

  it("auto-suspends sender after N abuse reports", async () => {
    const db = getDb();
    const uid = `usr_ab_${crypto.randomBytes(5).toString("hex")}`;
    const docId = `doc_ab_${crypto.randomBytes(5).toString("hex")}`;
    await db.insert(users).values({
      id: uid,
      name: "Suspect Sender",
      email: `${uid}@spam.test`,
      emailVerified: true,
    });
    createdUsers.push(uid);

    await db.insert(documents).values({
      id: docId,
      ownerId: uid,
      title: "Suspicious Invoice",
      message: "",
      originalKey: `originals/${uid}/x.pdf`,
      originalSizeBytes: 100,
      originalSha256: "e".repeat(64),
      pageCount: 1,
      expiresAt: new Date(Date.now() + 86400_000),
    });

    const threshold = SITE_CONFIG.autoSuspendAbuseReports;
    let lastAutoSuspended = false;
    for (let i = 0; i < threshold; i++) {
      const res = await submitAbuseReport({
        documentId: docId,
        reporterEmail: `victim${i}@example.com`,
        reason: `Phishing attempt #${i + 1}`,
        ip: "203.0.113.55",
        userAgent: "Vitest",
      });
      createdReports.push(res.reportId);
      lastAutoSuspended = res.autoSuspended;
    }

    expect(lastAutoSuspended).toBe(true);
    const [u] = await db.select().from(users).where(eq(users.id, uid));
    expect(u.abuseCount).toBe(threshold);
    expect(u.suspendedAt).not.toBeNull();
  });

  it("returns pg_total_relation_size and row counts for all public tables", async () => {
    const stats = await getAdminDbStats();
    expect(stats.dbSizeBytes).toBeGreaterThan(0);
    expect(stats.dbSizeLimitMb).toBe(SITE_CONFIG.dbSizeLimitMb);
    const names = stats.tables.map((t) => t.tableName);
    expect(names).toContain("documents");
    expect(names).toContain("recipients");
    expect(names).toContain("fields");
    expect(names).toContain("audit_events");
    expect(names).toContain("audit_summaries");
    expect(names).toContain("rate_limits");
  });
});
