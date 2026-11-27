import { and, asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { documents, recipients } from "@/db/schema";
import { requireAuthenticatedUser } from "@/lib/auth/session-guard";
import { createPresignedDownloadUrl } from "@/lib/storage/r2";
import { renderAuditTrailPdf } from "@/lib/pdf/audit-page";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authRes = await requireAuthenticatedUser(request);
  if (!authRes.ok) return authRes.response;

  const { id } = await context.params;
  const url = new URL(request.url);
  const kind = url.searchParams.get("kind") || "final";

  const db = getDb();
  const [doc] = await db
    .select()
    .from(documents)
    .where(and(eq(documents.id, id), eq(documents.ownerId, authRes.user.id)))
    .limit(1);

  if (!doc) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  if (kind === "audit") {
    const recRows = await db
      .select()
      .from(recipients)
      .where(eq(recipients.documentId, doc.id))
      .orderBy(asc(recipients.signingOrder));

    const auditBytes = await renderAuditTrailPdf({
      documentId: doc.id,
      title: doc.title,
      ownerEmail: authRes.user.email,
      originalSha256: doc.originalSha256,
      finalSha256: doc.finalSha256 || "(not yet completed)",
      completedAt: doc.completedAt || new Date(),
      recipients: recRows.map((r) => ({
        name: r.name,
        email: r.email,
        role: r.role,
        status: r.status,
        actedAt: r.actedAt,
        ip: r.ip,
        userAgent: r.userAgent,
        declineReason: r.declineReason,
      })),
    });

    const copy = new Uint8Array(auditBytes.byteLength);
    copy.set(auditBytes);
    return new NextResponse(copy.buffer, {
      status: 200,
      headers: {
        "content-type": "application/pdf",
        "content-disposition": `attachment; filename="audit-${doc.id}.pdf"`,
        "cache-control": "private, no-store",
      },
    });
  }

  const key = kind === "original" ? doc.originalKey : doc.finalKey;
  if (!key) {
    return NextResponse.json({ error: "FILE_NOT_READY" }, { status: 404 });
  }

  const presigned = await createPresignedDownloadUrl({
    key,
    filename: `${doc.id}-${kind}.pdf`,
    expiresInSeconds: 180,
    origin: url.origin,
  });

  return NextResponse.json(
    { url: presigned.url, expiresIn: presigned.expiresIn },
    { headers: { "cache-control": "private, no-store" } }
  );
}
