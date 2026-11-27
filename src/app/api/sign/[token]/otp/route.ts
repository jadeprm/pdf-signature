import { NextResponse } from "next/server";
import { z } from "zod";
import {
  issueRecipientOtp,
  verifyRecipientOtp,
} from "@/lib/documents/signing-service";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { extractClientIp } from "@/lib/security/sanitize";

const otpBodySchema = z.discriminatedUnion("mode", [
  z.object({ mode: z.literal("send") }),
  z.object({ mode: z.literal("verify"), code: z.string().min(6).max(6) }),
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const ip = extractClientIp(request.headers);
  const rl = await checkRateLimit({
    scope: "sign_otp",
    identifier: ip || "anon",
    limit: 10,
    windowSeconds: 600,
  });
  if (!rl.allowed) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const { token } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = otpBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  if (parsed.data.mode === "send") {
    const res = await issueRecipientOtp(token);
    if (!res.ok) {
      return NextResponse.json({ error: res.error }, { status: res.status });
    }
    return NextResponse.json(res);
  }

  const res = await verifyRecipientOtp({
    token,
    code: parsed.data.code,
    ip,
    userAgent: request.headers.get("user-agent"),
  });
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }
  return NextResponse.json({ ok: true });
}
