import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session-guard";
import { voidDocumentRequest } from "@/lib/documents/manage-service";
import { extractClientIp } from "@/lib/security/sanitize";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authRes = await requireAuthenticatedUser(request);
  if (!authRes.ok) return authRes.response;

  const { id } = await context.params;
  const res = await voidDocumentRequest({
    documentId: id,
    ownerId: authRes.user.id,
    ownerEmail: authRes.user.email,
    origin: new URL(request.url).origin,
    ip: extractClientIp(request.headers),
    userAgent: request.headers.get("user-agent"),
  });
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true });
}
