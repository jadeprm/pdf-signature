import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { extractClientIp } from "@/lib/security/sanitize";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { submitAbuseReport } from "@/lib/security/abuse-service";

const abuseSchema = z.object({
  documentId: z.string().max(64).optional(),
  reporterEmail: z.string().email().max(320).optional(),
  reason: z.string().trim().min(3).max(1000),
  turnstileToken: z.string().optional(),
});

export async function POST(request: Request) {
  const ip = extractClientIp(request.headers);
  const rl = await checkRateLimit({
    scope: "abuse_report",
    identifier: ip || "anon",
    limit: 10,
    windowSeconds: 3600,
  });
  if (!rl.allowed) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const parsed = abuseSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const ts = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!ts.ok) {
    return NextResponse.json({ error: "TURNSTILE_FAILED" }, { status: 400 });
  }

  const res = await submitAbuseReport({
    documentId: parsed.data.documentId,
    reporterEmail: parsed.data.reporterEmail,
    reason: parsed.data.reason,
    ip,
    userAgent: request.headers.get("user-agent"),
  });

  return NextResponse.json({ ok: true, ...res }, { status: 201 });
}
