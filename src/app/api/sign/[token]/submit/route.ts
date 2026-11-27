import { NextResponse } from "next/server";
import { z } from "zod";
import { submitRecipientAction } from "@/lib/documents/signing-service";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { extractClientIp } from "@/lib/security/sanitize";

const submitSchema = z.object({
  action: z.enum(["sign", "approve", "decline"]),
  consent: z.boolean().default(false),
  declineReason: z.string().max(500).optional(),
  expectedDocumentId: z.string().max(64).optional(),
  fields: z
    .array(
      z.object({
        fieldId: z.string().min(1).max(64),
        text: z.string().max(1000).optional(),
        pngDataUrl: z.string().max(7_000_000).optional(),
      })
    )
    .max(200)
    .optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  const ip = extractClientIp(request.headers);
  const rl = await checkRateLimit({
    scope: "sign_submit",
    identifier: ip || "anon",
    limit: 20,
    windowSeconds: 300,
  });
  if (!rl.allowed) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = submitSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const { token } = await context.params;
  const res = await submitRecipientAction({
    token,
    expectedDocumentId: parsed.data.expectedDocumentId,
    action: parsed.data.action,
    consent: parsed.data.consent,
    declineReason: parsed.data.declineReason,
    fields: parsed.data.fields,
    ip,
    userAgent: request.headers.get("user-agent"),
    origin: new URL(request.url).origin,
  });

  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.status });
  }

  return NextResponse.json(res);
}
