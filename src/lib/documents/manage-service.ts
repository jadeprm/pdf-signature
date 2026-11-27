import crypto from "node:crypto";
import * as React from "react";
import { and, eq, inArray } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import {
  auditEvents,
  auditSummaries,
  documents,
  fields,
  recipients,
  users,
} from "@/db/schema";
import { generateRecipientToken } from "@/lib/security/tokens";
import { compactAuditMeta, truncateUserAgent } from "@/lib/security/sanitize";
import { sendTransactionalEmail } from "@/lib/email/transport";
import {
  ActionInviteEmail,
  VoidedEmail,
} from "@/lib/email/templates/WorkflowEmails";
import { formatThaiDate } from "@/lib/pdf/dates";
import { deleteObjects } from "@/lib/storage/r2";

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(10).toString("hex")}`;
}

export async function resendRecipientInvite(options: {
  documentId: string;
  ownerId: string;
  ownerEmail: string;
  recipientId: string;
  origin?: string;
  ip: string | null;
  userAgent: string | null;
}) {
  const db = getDb();
  const [doc] = await db
    .select()
    .from(documents)
    .where(
      and(
        eq(documents.id, options.documentId),
        eq(documents.ownerId, options.ownerId)
      )
    )
    .limit(1);
  if (!doc) return { ok: false as const, error: "NOT_FOUND", status: 404 };
  if (doc.status !== "sent" && doc.status !== "in_progress") {
    return { ok: false as const, error: "DOCUMENT_NOT_ACTIVE", status: 409 };
  }

  const [rec] = await db
    .select()
    .from(recipients)
    .where(
      and(
        eq(recipients.id, options.recipientId),
        eq(recipients.documentId, doc.id)
      )
    )
    .limit(1);
  if (!rec) return { ok: false as const, error: "RECIPIENT_NOT_FOUND", status: 404 };
  if (
    rec.role === "cc" ||
    rec.status === "signed" ||
    rec.status === "approved" ||
    rec.status === "declined"
  ) {
    return { ok: false as const, error: "RECIPIENT_ALREADY_ACTED", status: 409 };
  }

  const { token, tokenHash } = generateRecipientToken();
  await db
    .update(recipients)
    .set({ status: "sent", tokenHash })
    .where(eq(recipients.id, rec.id));

  await db.insert(auditEvents).values({
    id: makeId("aud"),
    documentId: doc.id,
    recipientId: rec.id,
    eventType: "resent",
    actorEmail: options.ownerEmail,
    ip: options.ip,
    userAgent: truncateUserAgent(options.userAgent),
    meta: compactAuditMeta({ targetEmail: rec.email }),
  });

  const baseUrl = options.origin || SITE_CONFIG.siteUrl;
  const actionUrl = `${baseUrl}/s/${token}`;
  await sendTransactionalEmail({
    to: rec.email,
    subject: `${SITE_CONFIG.brandName}: ส่งคำขอลงนามอีกครั้ง — "${doc.title}"`,
    react: React.createElement(ActionInviteEmail, {
      kind: rec.role === "approver" ? "approval_request" : "request",
      recipientName: rec.name,
      senderEmail: options.ownerEmail,
      documentTitle: doc.title,
      message: doc.message || undefined,
      actionUrl,
      expiresLabel: formatThaiDate(doc.expiresAt),
      abuseUrl: `${actionUrl}?report=1`,
      unsubscribeUrl: `${baseUrl}/api/sign/${token}/unsubscribe`,
    }),
  });

  return {
    ok: true as const,
    ...(process.env.NODE_ENV !== "production" ? { devSignUrl: actionUrl } : {}),
  };
}

export async function editRecipientBeforeAct(options: {
  documentId: string;
  ownerId: string;
  ownerEmail: string;
  recipientId: string;
  newEmail: string;
  newName?: string;
  origin?: string;
  ip: string | null;
  userAgent: string | null;
}) {
  const db = getDb();
  const [doc] = await db
    .select()
    .from(documents)
    .where(
      and(
        eq(documents.id, options.documentId),
        eq(documents.ownerId, options.ownerId)
      )
    )
    .limit(1);
  if (!doc) return { ok: false as const, error: "NOT_FOUND", status: 404 };
  if (doc.status !== "sent" && doc.status !== "in_progress") {
    return { ok: false as const, error: "DOCUMENT_NOT_ACTIVE", status: 409 };
  }

  const [rec] = await db
    .select()
    .from(recipients)
    .where(
      and(
        eq(recipients.id, options.recipientId),
        eq(recipients.documentId, doc.id)
      )
    )
    .limit(1);
  if (!rec) return { ok: false as const, error: "RECIPIENT_NOT_FOUND", status: 404 };
  if (rec.actedAt || rec.status === "signed" || rec.status === "approved" || rec.status === "declined") {
    return { ok: false as const, error: "RECIPIENT_ALREADY_ACTED", status: 409 };
  }

  const email = options.newEmail.trim().toLowerCase();
  const name = (options.newName || rec.name).trim().slice(0, 200);
  const wasSent = rec.status === "sent" || rec.status === "viewed";
  const rotated = wasSent ? generateRecipientToken() : null;

  await db
    .update(recipients)
    .set({
      email,
      name,
      tokenHash: rotated ? rotated.tokenHash : rec.tokenHash,
      otpHash: null,
      otpVerifiedAt: null,
    })
    .where(eq(recipients.id, rec.id));

  await db.insert(auditEvents).values({
    id: makeId("aud"),
    documentId: doc.id,
    recipientId: rec.id,
    eventType: "recipient_edited",
    actorEmail: options.ownerEmail,
    ip: options.ip,
    userAgent: truncateUserAgent(options.userAgent),
    meta: compactAuditMeta({ from: rec.email, to: email }),
  });

  if (rotated) {
    const baseUrl = options.origin || SITE_CONFIG.siteUrl;
    const actionUrl = `${baseUrl}/s/${rotated.token}`;
    await sendTransactionalEmail({
      to: email,
      subject: `${SITE_CONFIG.brandName}: คำขอลงนามเอกสาร "${doc.title}"`,
      react: React.createElement(ActionInviteEmail, {
        kind: rec.role === "approver" ? "approval_request" : "request",
        recipientName: name,
        senderEmail: options.ownerEmail,
        documentTitle: doc.title,
        message: doc.message || undefined,
        actionUrl,
        expiresLabel: formatThaiDate(doc.expiresAt),
        abuseUrl: `${actionUrl}?report=1`,
        unsubscribeUrl: `${baseUrl}/api/sign/${rotated.token}/unsubscribe`,
      }),
    });
  }

  return { ok: true as const };
}

export async function voidDocumentRequest(options: {
  documentId: string;
  ownerId: string;
  ownerEmail: string;
  origin?: string;
  ip: string | null;
  userAgent: string | null;
}) {
  const db = getDb();
  const [doc] = await db
    .select()
    .from(documents)
    .where(
      and(
        eq(documents.id, options.documentId),
        eq(documents.ownerId, options.ownerId)
      )
    )
    .limit(1);
  if (!doc) return { ok: false as const, error: "NOT_FOUND", status: 404 };
  if (doc.status === "completed" || doc.status === "voided") {
    return { ok: false as const, error: "CANNOT_VOID", status: 409 };
  }

  const now = new Date();
  const recRows = await db
    .select()
    .from(recipients)
    .where(eq(recipients.documentId, doc.id));

  await db.transaction(async (tx) => {
    await tx
      .update(documents)
      .set({ status: "voided", voidedAt: now, updatedAt: now })
      .where(eq(documents.id, doc.id));
    await tx
      .update(recipients)
      .set({ tokenHash: null, otpHash: null })
      .where(eq(recipients.documentId, doc.id));
    await tx.insert(auditEvents).values({
      id: makeId("aud"),
      documentId: doc.id,
      eventType: "voided",
      actorEmail: options.ownerEmail,
      ip: options.ip,
      userAgent: truncateUserAgent(options.userAgent),
      meta: {},
    });
  });

  const baseUrl = options.origin || SITE_CONFIG.siteUrl;
  for (const rec of recRows) {
    if (rec.status === "sent" || rec.status === "viewed") {
      await sendTransactionalEmail({
        to: rec.email,
        subject: `${SITE_CONFIG.brandName}: ยกเลิกคำขอลงนาม "${doc.title}"`,
        react: React.createElement(VoidedEmail, {
          senderEmail: options.ownerEmail,
          documentTitle: doc.title,
          abuseUrl: `${baseUrl}/th/contact`,
        }),
      });
    }
  }

  return { ok: true as const };
}

/**
 * PDPA Data-Subject Deletion ("ลบบัญชีและข้อมูลทั้งหมด"):
 * Deletes all R2 objects (originals, finals, signature PNGs) first, then removes
 * audit summaries and user row (cascading sessions, accounts, documents, recipients,
 * fields, audit_events).
 */
export async function deleteUserAccountAndData(userId: string): Promise<{
  deletedDocs: number;
  deletedObjects: number;
}> {
  const db = getDb();
  const userDocs = await db
    .select({
      id: documents.id,
      originalKey: documents.originalKey,
      finalKey: documents.finalKey,
    })
    .from(documents)
    .where(eq(documents.ownerId, userId));

  const keysToDelete: string[] = [];
  const docIds = userDocs.map((d) => d.id);
  for (const d of userDocs) {
    if (d.originalKey) keysToDelete.push(d.originalKey);
    if (d.finalKey) keysToDelete.push(d.finalKey);
  }

  if (docIds.length > 0) {
    const sigFields = await db
      .select({ valueKey: fields.valueKey })
      .from(fields)
      .where(inArray(fields.documentId, docIds));
    for (const f of sigFields) {
      if (f.valueKey) keysToDelete.push(f.valueKey);
    }
  }

  // Delete R2 objects FIRST before dropping DB rows
  await deleteObjects(keysToDelete);

  await db.transaction(async (tx) => {
    await tx.delete(auditSummaries).where(eq(auditSummaries.ownerId, userId));
    await tx.delete(users).where(eq(users.id, userId));
  });

  return {
    deletedDocs: docIds.length,
    deletedObjects: keysToDelete.length,
  };
}
