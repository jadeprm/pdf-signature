import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/auth/session-guard";
import { resendRecipientInvite } from "@/lib/documents/manage-service";
import { extractClientIp } from "@/lib/security/sanitize";
import { checkRateLimit } from "@/lib/security/rate-limit";

const schema = z.object({ recipientId: z.string().min(1).max(64) });

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authRes = await requireAuthenticatedUser(request, {
    requireVerifiedEmail: true,
  });
  if (!authRes.ok) return authRes.response;

  const rl = await checkRateLimit({
    scope: "resend_invite",
    identifier: authRes.user.id,
    limit: 20,
    windowSeconds: 3600,
  });
  if (!rl.allowed) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const { id } = await context.params;
  const res = await resendRecipientInvite({
    documentId: id,
    ownerId: authRes.user.id,
    ownerEmail: authRes.user.email,
    recipientId: parsed.data.recipientId,
    origin: new URL(request.url).origin,
    ip: extractClientIp(request.headers),
    userAgent: request.headers.get("user-agent"),
  });
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json(res);
}
