import crypto from "node:crypto";
import * as React from "react";
import { and, asc, eq, sql } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import { auditEvents, documents, fields, recipients, users } from "@/db/schema";
import {
  generateOtpCode,
  generateRecipientToken,
  hashToken,
  isExpired,
  verifyTokenHash,
} from "@/lib/security/tokens";
import { compactAuditMeta, truncateUserAgent } from "@/lib/security/sanitize";
import {
  createPresignedDownloadUrl,
  makeObjectKey,
  putObjectBytes,
} from "@/lib/storage/r2";
import { validateServerPngBytes } from "@/lib/pdf/server-validate";
import { flattenAndAppendAuditServer } from "@/lib/pdf/server-flatten";
import { sendTransactionalEmail } from "@/lib/email/transport";
import {
  ActionInviteEmail,
  CompletedEmail,
  DeclinedEmail,
  OtpEmail,
} from "@/lib/email/templates/WorkflowEmails";
import { formatFieldDate, formatThaiDate } from "@/lib/pdf/dates";
import type { DateFormat, NumeralSystem } from "@/lib/pdf/types";

const TEN_MB = 10 * 1024 * 1024;

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(10).toString("hex")}`;
}

export interface SubmittedFieldValue {
  fieldId: string;
  text?: string;
  /** PNG base64 / data URL sent over HTTPS, decoded, validated, and uploaded to R2 — NEVER stored in Postgres */
  pngDataUrl?: string;
}

function decodeBase64Png(dataUrl: string): Uint8Array {
  const b64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
  return new Uint8Array(Buffer.from(b64, "base64"));
}

export async function getRecipientSigningView(options: {
  token: string;
  origin?: string;
  ip: string | null;
  userAgent: string | null;
}) {
  const tokenHash = hashToken(options.token);
  const db = getDb();

  const [rec] = await db
    .select()
    .from(recipients)
    .where(eq(recipients.tokenHash, tokenHash))
    .limit(1);

  if (!rec) {
    return { ok: false as const, error: "TOKEN_INVALID_OR_USED", status: 404 };
  }

  const [doc] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, rec.documentId))
    .limit(1);

  if (!doc) {
    return { ok: false as const, error: "NOT_FOUND", status: 404 };
  }

  if (doc.status === "voided") {
    return { ok: false as const, error: "DOCUMENT_VOIDED", status: 410 };
  }
  if (doc.status === "declined") {
    return { ok: false as const, error: "DOCUMENT_DECLINED", status: 410 };
  }
  if (doc.status === "completed") {
    return { ok: false as const, error: "DOCUMENT_COMPLETED", status: 410 };
  }
  if (doc.status === "expired" || isExpired(doc.expiresAt)) {
    // Clear expired token immediately
    await db
      .update(documents)
      .set({ status: "expired", updatedAt: new Date() })
      .where(eq(documents.id, doc.id));
    await db
      .update(recipients)
      .set({ tokenHash: null })
      .where(eq(recipients.documentId, doc.id));
    return { ok: false as const, error: "TOKEN_EXPIRED", status: 410 };
  }

  if (
    rec.status === "signed" ||
    rec.status === "approved" ||
    rec.status === "declined"
  ) {
    return { ok: false as const, error: "ALREADY_ACTED", status: 410 };
  }

  const [owner] = await db
    .select({ email: users.email, name: users.name })
    .from(users)
    .where(eq(users.id, doc.ownerId))
    .limit(1);

  const recFields = await db
    .select({
      id: fields.id,
      kind: fields.kind,
      page: fields.page,
      x: fields.x,
      y: fields.y,
      w: fields.w,
      h: fields.h,
      required: fields.required,
      dateFormat: fields.dateFormat,
      numeralSystem: fields.numeralSystem,
      label: fields.label,
      groupId: fields.groupId,
      opacity: fields.opacity,
    })
    .from(fields)
    .where(
      and(eq(fields.documentId, doc.id), eq(fields.recipientId, rec.id))
    );

  // Record first view
  if (!rec.viewedAt) {
    const now = new Date();
    await db
      .update(recipients)
      .set({
        status: rec.status === "sent" ? "viewed" : rec.status,
        viewedAt: now,
      })
      .where(eq(recipients.id, rec.id));
    await db.insert(auditEvents).values({
      id: makeId("aud"),
      documentId: doc.id,
      recipientId: rec.id,
      eventType: "viewed",
      actorEmail: rec.email,
      ip: options.ip,
      userAgent: truncateUserAgent(options.userAgent),
      meta: compactAuditMeta({ role: rec.role }),
    });
  }

  const otpRequired = doc.requireOtp && !rec.otpVerifiedAt;
  const pdfUrl = otpRequired
    ? null
    : (
        await createPresignedDownloadUrl({
          key: doc.originalKey,
          inline: true,
          expiresInSeconds: 300,
          origin: options.origin,
        })
      ).url;

  return {
    ok: true as const,
    data: {
      documentId: doc.id,
      title: doc.title,
      message: doc.message,
      pageCount: doc.pageCount,
      expiresAt: doc.expiresAt,
      senderEmail: owner?.email || "",
      senderName: owner?.name || "",
      recipient: {
        id: rec.id,
        name: rec.name,
        email: rec.email,
        role: rec.role,
      },
      otpRequired,
      pdfUrl,
      fields: recFields,
    },
  };
}

export async function issueRecipientOtp(token: string) {
  const tokenHash = hashToken(token);
  const db = getDb();

  const [rec] = await db
    .select()
    .from(recipients)
    .where(eq(recipients.tokenHash, tokenHash))
    .limit(1);
  if (!rec) return { ok: false as const, error: "TOKEN_INVALID", status: 404 };

  const [doc] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, rec.documentId))
    .limit(1);
  if (!doc || isExpired(doc.expiresAt)) {
    return { ok: false as const, error: "TOKEN_EXPIRED", status: 410 };
  }

  const [owner] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, doc.ownerId))
    .limit(1);

  const { code, hash } = generateOtpCode();
  const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await db
    .update(recipients)
    .set({ otpHash: hash, otpExpiresAt })
    .where(eq(recipients.id, rec.id));

  await sendTransactionalEmail({
    to: rec.email,
    subject: `${SITE_CONFIG.brandName}: รหัส OTP ยืนยันตัวตน (${code})`,
    react: React.createElement(OtpEmail, {
      code,
      documentTitle: doc.title,
      senderEmail: owner?.email || "",
    }),
  });

  return {
    ok: true as const,
    ...(process.env.NODE_ENV !== "production" ? { devOtp: code } : {}),
  };
}

export async function verifyRecipientOtp(options: {
  token: string;
  code: string;
  ip: string | null;
  userAgent: string | null;
}) {
  const tokenHash = hashToken(options.token);
  const db = getDb();

  const [rec] = await db
    .select()
    .from(recipients)
    .where(eq(recipients.tokenHash, tokenHash))
    .limit(1);
  if (!rec || !rec.otpHash || isExpired(rec.otpExpiresAt)) {
    return { ok: false as const, error: "OTP_EXPIRED", status: 400 };
  }
  if (!verifyTokenHash(options.code.trim(), rec.otpHash)) {
    return { ok: false as const, error: "OTP_INVALID", status: 400 };
  }

  await db
    .update(recipients)
    .set({ otpVerifiedAt: new Date(), otpHash: null, otpExpiresAt: null })
    .where(eq(recipients.id, rec.id));

  await db.insert(auditEvents).values({
    id: makeId("aud"),
    documentId: rec.documentId,
    recipientId: rec.id,
    eventType: "otp_verified",
    actorEmail: rec.email,
    ip: options.ip,
    userAgent: truncateUserAgent(options.userAgent),
    meta: {},
  });

  return { ok: true as const };
}

export async function submitRecipientAction(options: {
  token: string;
  /** Optional explicit documentId check to prove a token can never reach another document */
  expectedDocumentId?: string;
  action: "sign" | "approve" | "decline";
  consent: boolean;
  declineReason?: string;
  fields?: SubmittedFieldValue[];
  ip: string | null;
  userAgent: string | null;
  origin?: string;
}) {
  const tokenHash = hashToken(options.token);
  const db = getDb();

  const [recInitial] = await db
    .select()
    .from(recipients)
    .where(eq(recipients.tokenHash, tokenHash))
    .limit(1);

  if (!recInitial) {
    return { ok: false as const, error: "TOKEN_INVALID_OR_USED", status: 404 };
  }

  if (
    options.expectedDocumentId &&
    recInitial.documentId !== options.expectedDocumentId
  ) {
    return { ok: false as const, error: "TOKEN_DOCUMENT_MISMATCH", status: 403 };
  }

  const [docInitial] = await db
    .select()
    .from(documents)
    .where(eq(documents.id, recInitial.documentId))
    .limit(1);

  if (!docInitial) {
    return { ok: false as const, error: "NOT_FOUND", status: 404 };
  }
  if (docInitial.status === "expired" || isExpired(docInitial.expiresAt)) {
    return { ok: false as const, error: "TOKEN_EXPIRED", status: 410 };
  }
  if (
    docInitial.status === "declined" ||
    docInitial.status === "voided" ||
    docInitial.status === "completed"
  ) {
    return { ok: false as const, error: "DOCUMENT_CLOSED", status: 410 };
  }
  if (docInitial.requireOtp && !recInitial.otpVerifiedAt) {
    return { ok: false as const, error: "OTP_REQUIRED", status: 403 };
  }

  if (options.action === "decline") {
    const reason = (options.declineReason || "").trim().slice(0, 500);
    if (!reason) {
      return { ok: false as const, error: "DECLINE_REASON_REQUIRED", status: 400 };
    }

    const now = new Date();
    const [owner] = await db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, docInitial.ownerId))
      .limit(1);

    await db.transaction(async (tx) => {
      await tx.execute(
        sql`SELECT id FROM documents WHERE id = ${docInitial.id} FOR UPDATE`
      );
      await tx
        .update(recipients)
        .set({
          status: "declined",
          actedAt: now,
          declineReason: reason,
          tokenHash: null,
          otpHash: null,
          ip: options.ip,
          userAgent: truncateUserAgent(options.userAgent),
        })
        .where(eq(recipients.id, recInitial.id));

      // Clear remaining recipients' tokens so the flow stops cleanly
      await tx
        .update(recipients)
        .set({ tokenHash: null, otpHash: null })
        .where(eq(recipients.documentId, docInitial.id));

      await tx
        .update(documents)
        .set({ status: "declined", declinedAt: now, updatedAt: now })
        .where(eq(documents.id, docInitial.id));

      await tx.insert(auditEvents).values({
        id: makeId("aud"),
        documentId: docInitial.id,
        recipientId: recInitial.id,
        eventType: "declined",
        actorEmail: recInitial.email,
        ip: options.ip,
        userAgent: truncateUserAgent(options.userAgent),
        meta: compactAuditMeta({ reason }),
      });
    });

    const baseUrl = options.origin || SITE_CONFIG.siteUrl;
    if (owner?.email) {
      await sendTransactionalEmail({
        to: owner.email,
        subject: `${SITE_CONFIG.brandName}: เอกสาร "${docInitial.title}" ถูกปฏิเสธ`,
        react: React.createElement(DeclinedEmail, {
          senderEmail: owner.email,
          documentTitle: docInitial.title,
          declinedByName: recInitial.name,
          declinedByEmail: recInitial.email,
          reason,
          dashboardUrl: `${baseUrl}/dashboard/${docInitial.id}`,
          abuseUrl: `${baseUrl}/th/contact`,
        }),
      });
    }

    return { ok: true as const, status: "declined" as const };
  }

  // Sign / Approve path
  if (!options.consent) {
    return { ok: false as const, error: "CONSENT_REQUIRED", status: 400 };
  }

  // Load recipient's assigned fields and validate required fields + upload PNGs to R2
  const assignedFields = await db
    .select()
    .from(fields)
    .where(
      and(
        eq(fields.documentId, docInitial.id),
        eq(fields.recipientId, recInitial.id)
      )
    );

  const submittedMap = new Map(
    (options.fields || []).map((f) => [f.fieldId, f])
  );

  const fieldUpdates: Array<{
    id: string;
    valueText: string | null;
    valueKey: string | null;
    valueSizeBytes: number | null;
    valueSha256: string | null;
  }> = [];

  for (const fld of assignedFields) {
    const sub = submittedMap.get(fld.id);
    if (
      fld.kind === "signature" ||
      fld.kind === "initials" ||
      fld.kind === "seal"
    ) {
      if (!sub?.pngDataUrl) {
        if (fld.required && recInitial.role === "signer") {
          return {
            ok: false as const,
            error: "MISSING_REQUIRED_FIELD",
            status: 400,
          };
        }
        continue;
      }
      const pngBytes = decodeBase64Png(sub.pngDataUrl);
      const validPng = validateServerPngBytes(pngBytes);
      if (!validPng.ok) {
        return { ok: false as const, error: validPng.error, status: 400 };
      }
      const key = makeObjectKey("signatures", docInitial.id, "png");
      await putObjectBytes(key, pngBytes, "image/png");
      fieldUpdates.push({
        id: fld.id,
        valueText: null,
        valueKey: key,
        valueSizeBytes: validPng.sizeBytes,
        valueSha256: validPng.sha256,
      });
    } else if (fld.kind === "thumb") {
      // Print-only placeholder box — never requires biometric input
      fieldUpdates.push({
        id: fld.id,
        valueText: (sub?.text || fld.label || "Thumb Impression").trim().slice(0, 120),
        valueKey: null,
        valueSizeBytes: null,
        valueSha256: null,
      });
    } else if (fld.kind === "date") {
      const fmt = (fld.dateFormat as DateFormat | null) || "th";
      const numSys = (fld.numeralSystem as NumeralSystem | null) || "latin";
      const val =
        (sub?.text || "").trim().slice(0, 100) ||
        formatFieldDate(fmt, new Date(), { numerals: numSys });
      fieldUpdates.push({
        id: fld.id,
        valueText: val,
        valueKey: null,
        valueSizeBytes: null,
        valueSha256: null,
      });
    } else if (fld.kind === "checkbox") {
      const val = sub?.text === "false" ? "false" : "true";
      fieldUpdates.push({
        id: fld.id,
        valueText: val,
        valueKey: null,
        valueSizeBytes: null,
        valueSha256: null,
      });
    } else {
      const val = (sub?.text || "").trim().slice(0, 1000);
      if (!val && fld.required && recInitial.role === "signer") {
        return {
          ok: false as const,
          error: "MISSING_REQUIRED_FIELD",
          status: 400,
        };
      }
      fieldUpdates.push({
        id: fld.id,
        valueText: val || null,
        valueKey: null,
        valueSizeBytes: null,
        valueSha256: null,
      });
    }
  }

  const now = new Date();
  const recNewStatus = recInitial.role === "approver" ? "approved" : "signed";
  const eventType = recNewStatus;

  // Transactionally update recipient, clear tokenHash, and determine next step
  let nextRecipientToNotify: {
    id: string;
    name: string;
    email: string;
    role: string;
    token: string;
  } | null = null;
  let allCompleted = false;

  const txResult = await db.transaction(async (tx) => {
    await tx.execute(
      sql`SELECT id FROM documents WHERE id = ${docInitial.id} FOR UPDATE`
    );

    const [freshRec] = await tx
      .select()
      .from(recipients)
      .where(eq(recipients.id, recInitial.id))
      .limit(1);

    if (!freshRec || freshRec.tokenHash !== tokenHash) {
      return { ok: false as const, error: "TOKEN_INVALID_OR_USED", status: 409 };
    }

    for (const upd of fieldUpdates) {
      await tx
        .update(fields)
        .set({
          valueText: upd.valueText,
          valueKey: upd.valueKey,
          valueSizeBytes: upd.valueSizeBytes,
          valueSha256: upd.valueSha256,
        })
        .where(eq(fields.id, upd.id));
    }

    await tx
      .update(recipients)
      .set({
        status: recNewStatus,
        actedAt: now,
        tokenHash: null,
        otpHash: null,
        ip: options.ip,
        userAgent: truncateUserAgent(options.userAgent),
      })
      .where(eq(recipients.id, recInitial.id));

    await tx.insert(auditEvents).values({
      id: makeId("aud"),
      documentId: docInitial.id,
      recipientId: recInitial.id,
      eventType,
      actorEmail: recInitial.email,
      ip: options.ip,
      userAgent: truncateUserAgent(options.userAgent),
      meta: compactAuditMeta({ fieldsFilled: fieldUpdates.length }),
    });

    const allRecs = await tx
      .select()
      .from(recipients)
      .where(eq(recipients.documentId, docInitial.id))
      .orderBy(asc(recipients.signingOrder));

    const actionable = allRecs.filter((r) => r.role !== "cc");
    const pending = actionable.filter(
      (r) => r.status !== "signed" && r.status !== "approved"
    );

    if (pending.length === 0) {
      allCompleted = true;
    } else {
      await tx
        .update(documents)
        .set({ status: "in_progress", updatedAt: now })
        .where(eq(documents.id, docInitial.id));

      if (docInitial.orderMode === "sequential") {
        const nextRec = pending[0];
        if (nextRec && nextRec.status === "pending") {
          const { token: nextToken, tokenHash: nextHash } =
            generateRecipientToken();
          await tx
            .update(recipients)
            .set({ status: "sent", tokenHash: nextHash })
            .where(eq(recipients.id, nextRec.id));
          nextRecipientToNotify = {
            id: nextRec.id,
            name: nextRec.name,
            email: nextRec.email,
            role: nextRec.role,
            token: nextToken,
          };
        }
      }
    }

    return { ok: true as const };
  });

  if (!txResult.ok) return txResult;

  const [owner] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, docInitial.ownerId))
    .limit(1);
  const ownerEmail = owner?.email || "";
  const baseUrl = options.origin || SITE_CONFIG.siteUrl;

  if (nextRecipientToNotify) {
    const next = nextRecipientToNotify as {
      id: string;
      name: string;
      email: string;
      role: string;
      token: string;
    };
    const actionUrl = `${baseUrl}/s/${next.token}`;
    await sendTransactionalEmail({
      to: next.email,
      subject: `${SITE_CONFIG.brandName}: ถึงคิวของคุณ — "${docInitial.title}"`,
      react: React.createElement(ActionInviteEmail, {
        kind: "your_turn",
        recipientName: next.name,
        senderEmail: ownerEmail,
        documentTitle: docInitial.title,
        message: docInitial.message || undefined,
        actionUrl,
        expiresLabel: formatThaiDate(docInitial.expiresAt),
        abuseUrl: `${actionUrl}?report=1`,
        unsubscribeUrl: `${baseUrl}/api/sign/${next.token}/unsubscribe`,
      }),
    });
    return {
      ok: true as const,
      status: "in_progress" as const,
      ...(process.env.NODE_ENV !== "production"
        ? { devNextSignUrl: actionUrl }
        : {}),
    };
  }

  if (allCompleted) {
    let finalBytes: Uint8Array;
    let finalSha256: string;
    let finalKey: string;
    let allRecs: Array<typeof recipients.$inferSelect>;

    try {
      const [allFields, loadedRecs] = await Promise.all([
        db
          .select()
          .from(fields)
          .where(eq(fields.documentId, docInitial.id)),
        db
          .select()
          .from(recipients)
          .where(eq(recipients.documentId, docInitial.id))
          .orderBy(asc(recipients.signingOrder)),
      ]);
      allRecs = loadedRecs;

      const flattened = await flattenAndAppendAuditServer({
        documentId: docInitial.id,
        title: docInitial.title,
        ownerEmail,
        originalKey: docInitial.originalKey,
        originalSha256: docInitial.originalSha256,
        fields: allFields,
        recipients: allRecs.map((r) => ({
          name: r.name,
          email: r.email,
          role: r.role,
          status: r.status,
          actedAt: r.actedAt,
          ip: r.ip,
          userAgent: r.userAgent,
          declineReason: r.declineReason,
        })),
        completedAt: now,
      });
      finalBytes = flattened.finalBytes;
      finalSha256 = flattened.finalSha256;

      finalKey = makeObjectKey("finals", docInitial.id, "pdf");
      await putObjectBytes(finalKey, finalBytes, "application/pdf");

      await db
        .update(documents)
        .set({
          status: "completed",
          finalKey,
          finalSizeBytes: finalBytes.byteLength,
          finalSha256,
          completedAt: now,
          updatedAt: now,
        })
        .where(eq(documents.id, docInitial.id));

      await db.insert(auditEvents).values({
        id: makeId("aud"),
        documentId: docInitial.id,
        eventType: "completed",
        actorEmail: ownerEmail,
        ip: options.ip,
        userAgent: truncateUserAgent(options.userAgent),
        meta: compactAuditMeta({ finalSha256 }),
      });
    } catch (err) {
      // Restore recipient token so the signer can safely retry instead of hitting TOKEN_INVALID_OR_USED
      await db
        .update(recipients)
        .set({
          status: "sent",
          actedAt: null,
          tokenHash,
        })
        .where(eq(recipients.id, recInitial.id));
      console.error(
        "[sign/submit] finalize failed:",
        err instanceof Error ? err.message : err
      );
      return {
        ok: false as const,
        error: "FINALIZE_FAILED",
        status: 503,
      };
    }

    const download = await createPresignedDownloadUrl({
      key: finalKey,
      filename: `${docInitial.title}-completed.pdf`,
      expiresInSeconds: 7 * 24 * 60 * 60, // 7-day download link in email
      origin: baseUrl,
    });

    const attach = finalBytes.byteLength < TEN_MB;
    const attachments = attach
      ? [
          {
            filename: `${docInitial.title.replace(/[^\wก-๙.-]+/g, "_")}-completed.pdf`,
            content: Buffer.from(finalBytes),
            contentType: "application/pdf",
          },
        ]
      : undefined;

    const notifyEmails = Array.from(
      new Set([ownerEmail, ...allRecs.map((r) => r.email)].filter(Boolean))
    );

    for (const email of notifyEmails) {
      await sendTransactionalEmail({
        to: email,
        subject: `${SITE_CONFIG.brandName}: เอกสาร "${docInitial.title}" เสร็จสมบูรณ์แล้ว`,
        react: React.createElement(CompletedEmail, {
          senderEmail: ownerEmail,
          documentTitle: docInitial.title,
          downloadUrl: download.url,
          attached: attach,
          abuseUrl: `${baseUrl}/th/contact`,
        }),
        attachments,
      });
    }

    return { ok: true as const, status: "completed" as const, finalSha256 };
  }

  return { ok: true as const, status: "in_progress" as const };
}

export async function unsubscribeRecipientReminders(token: string) {
  const tokenHash = hashToken(token);
  const db = getDb();
  const updated = await db
    .update(recipients)
    .set({ remindersDisabled: true })
    .where(eq(recipients.tokenHash, tokenHash))
    .returning({ id: recipients.id });
  return updated.length > 0;
}
