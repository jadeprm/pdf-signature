import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session-guard";
import { sendDocumentRequest } from "@/lib/documents/service";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { extractClientIp } from "@/lib/security/sanitize";
import { verifyTurnstileToken } from "@/lib/security/turnstile";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authRes = await requireAuthenticatedUser(request, {
    requireVerifiedEmail: true,
  });
  if (!authRes.ok) return authRes.response;

  const ip = extractClientIp(request.headers);
  const rl = await checkRateLimit({
    scope: "send_doc",
    identifier: authRes.user.id,
    limit: 10,
    windowSeconds: 3600,
  });
  if (!rl.allowed) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  let body: { turnstileToken?: string } = {};
  try {
    body = (await request.json()) as { turnstileToken?: string };
  } catch {
    // empty body allowed when Turnstile disabled in local dev
  }

  const ts = await verifyTurnstileToken(body.turnstileToken, ip);
  if (!ts.ok) {
    return NextResponse.json(
      { error: ts.error || "TURNSTILE_FAILED" },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  const origin = new URL(request.url).origin;

  const result = await sendDocumentRequest({
    documentId: id,
    ownerId: authRes.user.id,
    ownerEmail: authRes.user.email,
    ip,
    userAgent: request.headers.get("user-agent"),
    origin,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ ok: true, dispatched: result.dispatched });
}
