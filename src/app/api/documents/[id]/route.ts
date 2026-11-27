import { and, asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { auditEvents, documents, fields, recipients } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session-guard";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authRes = await requireAuthenticatedUser(request);
  if (!authRes.ok) return authRes.response;

  const { id } = await context.params;
  const db = getDb();

  const [doc] = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, id), eq(documents.ownerId, authRes.user.id)))
    .limit(1);

  if (!doc) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const [recRows, fieldRows, eventRows] = await Promise.all([
    db
      .select({
        id: recipients.id,
        name: recipients.name,
        email: recipients.email,
        role: recipients.role,
        signingOrder: recipients.signingOrder,
        status: recipients.status,
        viewedAt: recipients.viewedAt,
        actedAt: recipients.actedAt,
        declineReason: recipients.declineReason,
      })
      .from(recipients)
      .where(eq(recipients.documentId, id))
      .orderBy(asc(recipients.signingOrder)),
    db
      .select({
        id: fields.id,
        recipientId: fields.recipientId,
        kind: fields.kind,
        page: fields.page,
        x: fields.x,
        y: fields.y,
        w: fields.w,
        h: fields.h,
        required: fields.required,
      })
      .from(fields)
      .where(eq(fields.documentId, id)),
    db
      .select({
        id: auditEvents.id,
        eventType: auditEvents.eventType,
        actorEmail: auditEvents.actorEmail,
        ip: auditEvents.ip,
        userAgent: auditEvents.userAgent,
        meta: auditEvents.meta,
        createdAt: auditEvents.createdAt,
      })
      .from(auditEvents)
      .where(eq(auditEvents.documentId, id))
      .orderBy(asc(auditEvents.createdAt)),
  ]);

  return NextResponse.json({
    document: {
      id: doc.id,
      title: doc.title,
      message: doc.message,
      status: doc.status,
      orderMode: doc.orderMode,
      pageCount: doc.pageCount,
      originalSha256: doc.originalSha256,
      finalSha256: doc.finalSha256,
      hasFinal: Boolean(doc.finalKey),
      expiresAt: doc.expiresAt,
      reminderMode: doc.reminderMode,
      requireOtp: doc.requireOtp,
      createdAt: doc.createdAt,
      completedAt: doc.completedAt,
      declinedAt: doc.declinedAt,
      voidedAt: doc.voidedAt,
    },
    recipients: recRows,
    fields: fieldRows,
    timeline: eventRows,
  });
}
