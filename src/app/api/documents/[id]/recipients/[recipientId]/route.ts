import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth/session-guard";
import { editRecipientBeforeAct } from "@/lib/documents/manage-service";
import { extractClientIp } from "@/lib/security/sanitize";

const schema = z.object({
  email: z.string().trim().email().max(320),
  name: z.string().trim().min(1).max(200).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; recipientId: string }> }
) {
  const authRes = await requireAuthenticatedUser(request, {
    requireVerifiedEmail: true,
  });
  if (!authRes.ok) return authRes.response;

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const { id, recipientId } = await context.params;
  const res = await editRecipientBeforeAct({
    documentId: id,
    ownerId: authRes.user.id,
    ownerEmail: authRes.user.email,
    recipientId,
    newEmail: parsed.data.email,
    newName: parsed.data.name,
    origin: new URL(request.url).origin,
    ip: extractClientIp(request.headers),
    userAgent: request.headers.get("user-agent"),
  });
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true });
}
