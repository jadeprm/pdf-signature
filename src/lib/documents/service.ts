import crypto from "node:crypto";
import * as React from "react";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import { auditEvents, documents, fields, recipients } from "@/db/schema";
import { verifyUploadedPdfObject } from "@/lib/pdf/server-validate";
import { validateRequestMessage } from "@/lib/security/message";
import { generateRecipientToken } from "@/lib/security/tokens";
import { getUserSendQuota } from "@/lib/security/quota";
import { compactAuditMeta, truncateUserAgent } from "@/lib/security/sanitize";
import { sendTransactionalEmail } from "@/lib/email/transport";
import { ActionInviteEmail } from "@/lib/email/templates/WorkflowEmails";
import { formatThaiDate } from "@/lib/pdf/dates";

export const recipientInputSchema = z.object({
  clientId: z.string().min(1).max(64).optional(),
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(320),
  role: z.enum(["signer", "approver", "cc"]),
  signingOrder: z.number().int().min(1).max(10).default(1),
});

export const fieldInputSchema = z.object({
  recipientIndex: z.number().int().min(0).max(9),
  kind: z.enum([
    "signature",
    "initials",
    "name",
    "date",
    "text",
    "checkbox",
    "place",
    "seal",
    "thumb",
  ]),
  page: z.number().int().min(1).max(SITE_CONFIG.maxPdfPages),
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
  w: z.number().min(0.01).max(1),
  h: z.number().min(0.01).max(1),
  required: z.boolean().default(true),
  dateFormat: z
    .enum([
      "th",
      "iso",
      "dmy_slash",
      "dmy_dash",
      "ymd_cjk",
      "jp_reiwa",
      "roc",
      "kr_dot",
      "indian_saka",
      "hijri_umalqura",
      "hijri_civil",
      "cn_lunar",
      "kr_dangi",
      "bangla",
    ])
    .optional(),
  numeralSystem: z.enum(["latin", "deva", "beng", "arabext"]).optional(),
  label: z.string().trim().max(120).optional(),
  groupId: z.string().trim().max(64).optional(),
  opacity: z.number().min(0.2).max(1).optional(),
});

export const createDocumentInputSchema = z.object({
  title: z.string().trim().min(1).max(200),
  message: z.string().max(SITE_CONFIG.maxMessageLength).optional().default(""),
  originalKey: z.string().min(5).max(512),
  orderMode: z.enum(["parallel", "sequential"]).default("parallel"),
  expiryDays: z
    .number()
    .int()
    .min(1)
    .max(SITE_CONFIG.maxExpiryDays)
    .default(SITE_CONFIG.defaultExpiryDays),
  reminderMode: z.enum(["off", "every_3_days"]).default("off"),
  requireOtp: z.boolean().default(false),
  recipients: z.array(recipientInputSchema).min(1).max(SITE_CONFIG.maxRecipients),
  fields: z.array(fieldInputSchema).max(500).default([]),
});

export type CreateDocumentInput = z.infer<typeof createDocumentInputSchema>;

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(10).toString("hex")}`;
}

export function validateSignerFields(
  recipientList: CreateDocumentInput["recipients"],
  fieldList: CreateDocumentInput["fields"]
): { ok: true } | { ok: false; error: string } {
  const actionable = recipientList.filter((r) => r.role !== "cc");
  if (actionable.length === 0) {
    return { ok: false, error: "AT_LEAST_ONE_SIGNER_OR_APPROVER_REQUIRED" };
  }

  for (let idx = 0; idx < recipientList.length; idx++) {
    const r = recipientList[idx];
    if (r.role === "signer") {
      const hasRequiredField = fieldList.some(
        (f) => f.recipientIndex === idx && f.required !== false
      );
      if (!hasRequiredField) {
        return { ok: false, error: "SIGNER_NEEDS_REQUIRED_FIELD" };
      }
    }
  }
  return { ok: true };
}

export async function createDraftDocument(options: {
  ownerId: string;
  ownerEmail: string;
  input: CreateDocumentInput;
  ip: string | null;
  userAgent: string | null;
}): Promise<
  | { ok: true; documentId: string; pageCount: number; originalSha256: string }
  | { ok: false; error: string; status: number }
> {
  const { ownerId, ownerEmail, input, ip, userAgent } = options;

  // Ensure the R2 object key is scoped to this owner's prefix
  if (!input.originalKey.startsWith(`originals/${ownerId}/`)) {
    return { ok: false, error: "INVALID_OBJECT_KEY", status: 403 };
  }

  const msgCheck = validateRequestMessage(input.message, ownerEmail);
  if (!msgCheck.ok) {
    return { ok: false, error: msgCheck.error || "INVALID_MESSAGE", status: 400 };
  }

  const signerFieldCheck = validateSignerFields(input.recipients, input.fields);
  if (!signerFieldCheck.ok) {
    return { ok: false, error: signerFieldCheck.error, status: 400 };
  }

  const verified = await verifyUploadedPdfObject(input.originalKey);
  if (!verified.ok) {
    return { ok: false, error: verified.error, status: 400 };
  }

  // Ensure all placed fields refer to pages that exist in the PDF
  for (const f of input.fields) {
    if (f.page > verified.pageCount) {
      return { ok: false, error: "FIELD_PAGE_OUT_OF_RANGE", status: 400 };
    }
  }

  const db = getDb();
  const docId = makeId("doc");
  const expiresAt = new Date(
    Date.now() + input.expiryDays * 24 * 60 * 60 * 1000
  );

  await db.transaction(async (tx) => {
    await tx.insert(documents).values({
      id: docId,
      ownerId,
      title: input.title,
      message: msgCheck.sanitized,
      status: "draft",
      orderMode: input.orderMode,
      originalKey: input.originalKey,
      originalSizeBytes: verified.sizeBytes,
      originalSha256: verified.sha256,
      pageCount: verified.pageCount,
      expiresAt,
      reminderMode: input.reminderMode,
      requireOtp: input.requireOtp,
    });

    const recipientRows = input.recipients.map((r, i) => ({
      id: makeId("rec"),
      documentId: docId,
      name: r.name,
      email: r.email.toLowerCase(),
      role: r.role,
      signingOrder: input.orderMode === "sequential" ? r.signingOrder || i + 1 : 1,
      status: "pending" as const,
    }));

    await tx.insert(recipients).values(recipientRows);

    if (input.fields.length > 0) {
      await tx.insert(fields).values(
        input.fields.map((f) => ({
          id: makeId("fld"),
          documentId: docId,
          recipientId: recipientRows[f.recipientIndex].id,
          kind: f.kind,
          page: f.page,
          x: f.x,
          y: f.y,
          w: f.w,
          h: f.h,
          required: f.required,
          dateFormat: f.kind === "date" ? f.dateFormat ?? "th" : null,
          numeralSystem: f.kind === "date" ? f.numeralSystem ?? "latin" : null,
          label: f.label ?? null,
          groupId: f.groupId ?? null,
          opacity: f.kind === "seal" ? f.opacity ?? 0.9 : null,
        }))
      );
    }

    await tx.insert(auditEvents).values({
      id: makeId("aud"),
      documentId: docId,
      eventType: "created",
      actorEmail: ownerEmail,
      ip,
      userAgent: truncateUserAgent(userAgent),
      meta: compactAuditMeta({
        recipients: recipientRows.length,
        pages: verified.pageCount,
      }),
    });
  });

  return {
    ok: true,
    documentId: docId,
    pageCount: verified.pageCount,
    originalSha256: verified.sha256,
  };
}

export async function sendDocumentRequest(options: {
  documentId: string;
  ownerId: string;
  ownerEmail: string;
  ip: string | null;
  userAgent: string | null;
  origin?: string;
}): Promise<
  | {
      ok: true;
      dispatched: Array<{
        recipientId: string;
        email: string;
        role: string;
        /** Returned ONLY in non-production/tests so integration tests can follow the link */
        devSignUrl?: string;
      }>;
    }
  | { ok: false; error: string; status: number }
> {
  const { documentId, ownerId, ownerEmail, ip, userAgent } = options;
  const db = getDb();

  const quota = await getUserSendQuota(ownerId);
  if (!quota.allowed) {
    return { ok: false, error: "QUOTA_EXCEEDED", status: 429 };
  }

  const [doc] = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, documentId), eq(documents.ownerId, ownerId)))
    .limit(1);

  if (!doc) {
    return { ok: false, error: "NOT_FOUND", status: 404 };
  }
  if (doc.status !== "draft") {
    return { ok: false, error: "ALREADY_SENT", status: 409 };
  }

  const recRows = await db
    .select()
    .from(recipients)
    .where(eq(recipients.documentId, documentId));

  const actionable = recRows
    .filter((r) => r.role !== "cc")
    .sort((a, b) => a.signingOrder - b.signingOrder);

  if (actionable.length === 0) {
    return { ok: false, error: "NO_ACTIONABLE_RECIPIENTS", status: 400 };
  }

  const targets =
    doc.orderMode === "sequential" ? [actionable[0]] : actionable;

  const issued: Array<{
    recipient: (typeof targets)[number];
    token: string;
    tokenHash: string;
  }> = targets.map((recipient) => {
    const { token, tokenHash } = generateRecipientToken();
    return { recipient, token, tokenHash };
  });

  await db.transaction(async (tx) => {
    await tx
      .update(documents)
      .set({ status: "sent", updatedAt: new Date() })
      .where(eq(documents.id, documentId));

    for (const item of issued) {
      await tx
        .update(recipients)
        .set({ status: "sent", tokenHash: item.tokenHash })
        .where(eq(recipients.id, item.recipient.id));
    }

    await tx.insert(auditEvents).values({
      id: makeId("aud"),
      documentId,
      eventType: "sent",
      actorEmail: ownerEmail,
      ip,
      userAgent: truncateUserAgent(userAgent),
      meta: compactAuditMeta({
        orderMode: doc.orderMode,
        sentCount: issued.length,
      }),
    });
  });

  const baseUrl = options.origin || SITE_CONFIG.siteUrl;
  const expiresLabel = formatThaiDate(doc.expiresAt);
  const dispatched: Array<{
    recipientId: string;
    email: string;
    role: string;
    devSignUrl?: string;
  }> = [];

  for (const item of issued) {
    const actionUrl = `${baseUrl}/s/${item.token}`;
    const abuseUrl = `${baseUrl}/s/${item.token}?report=1`;
    const unsubscribeUrl = `${baseUrl}/api/sign/${item.token}/unsubscribe`;
    const emailKind =
      item.recipient.role === "approver" ? "approval_request" : "request";

    await sendTransactionalEmail({
      to: item.recipient.email,
      subject:
        emailKind === "approval_request"
          ? `${SITE_CONFIG.brandName}: ขออนุมัติเอกสาร "${doc.title}"`
          : `${SITE_CONFIG.brandName}: ขอลงนามเอกสาร "${doc.title}"`,
      react: React.createElement(ActionInviteEmail, {
        kind: emailKind,
        recipientName: item.recipient.name,
        senderEmail: ownerEmail,
        documentTitle: doc.title,
        message: doc.message || undefined,
        actionUrl,
        expiresLabel,
        abuseUrl,
        unsubscribeUrl,
      }),
    });

    dispatched.push({
      recipientId: item.recipient.id,
      email: item.recipient.email,
      role: item.recipient.role,
      ...(process.env.NODE_ENV !== "production" ? { devSignUrl: actionUrl } : {}),
    });
  }

  // Keep lint happy if inArray unused later
  void inArray;

  return { ok: true, dispatched };
}
