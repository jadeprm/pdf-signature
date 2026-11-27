import * as React from "react";
import { NextResponse } from "next/server";
import { z } from "zod";
import { SITE_CONFIG } from "@/config/site";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { extractClientIp } from "@/lib/security/sanitize";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { sendTransactionalEmail } from "@/lib/email/transport";
import { BaseEmailLayout } from "@/lib/email/templates/BaseLayout";
import { Text } from "@react-email/components";

const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(320),
  message: z.string().trim().min(5).max(2000),
  turnstileToken: z.string().optional(),
});

export async function POST(request: Request) {
  const ip = extractClientIp(request.headers);
  const rl = await checkRateLimit({
    scope: "contact",
    identifier: ip || "anon",
    limit: 5,
    windowSeconds: 3600,
  });
  if (!rl.allowed) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const parsed = contactSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const ts = await verifyTurnstileToken(parsed.data.turnstileToken, ip);
  if (!ts.ok) {
    return NextResponse.json({ error: "TURNSTILE_FAILED" }, { status: 400 });
  }

  const inbox =
    process.env.CONTACT_TO_EMAIL || `support@${SITE_CONFIG.domain}`;

  await sendTransactionalEmail({
    to: inbox,
    subject: `[Contact] ${parsed.data.name} (${parsed.data.email})`,
    react: React.createElement(
      BaseEmailLayout,
      { preview: `Contact message from ${parsed.data.name}` },
      React.createElement(
        Text,
        null,
        `From: ${parsed.data.name} <${parsed.data.email}>`
      ),
      React.createElement(Text, null, parsed.data.message)
    ),
  });

  return NextResponse.json({ ok: true });
}
