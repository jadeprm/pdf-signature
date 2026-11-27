import { NextResponse } from "next/server";
import { getRecipientSigningView } from "@/lib/documents/signing-service";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { extractClientIp } from "@/lib/security/sanitize";

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const ip = extractClientIp(request.headers);
  const rl = await checkRateLimit({
    scope: "sign_view",
    identifier: ip || "anon",
    limit: 60,
    windowSeconds: 300,
  });
  if (!rl.allowed) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const { token } = await context.params;
  const res = await getRecipientSigningView({
    token,
    origin: new URL(request.url).origin,
    ip,
    userAgent: request.headers.get("user-agent"),
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }

  return NextResponse.json(res.data, {
    headers: { "cache-control": "private, no-store" },
  });
}
