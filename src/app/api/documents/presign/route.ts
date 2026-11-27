import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/auth/session-guard";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { createPresignedUploadUrl, makeObjectKey } from "@/lib/storage/r2";

export async function POST(request: Request) {
  const authRes = await requireAuthenticatedUser(request, {
    requireVerifiedEmail: true,
  });
  if (!authRes.ok) return authRes.response;

  const rl = await checkRateLimit({
    scope: "presign",
    identifier: authRes.user.id,
    limit: 20,
    windowSeconds: 3600,
  });
  if (!rl.allowed) {
    return NextResponse.json({ error: "RATE_LIMITED" }, { status: 429 });
  }

  const key = makeObjectKey("originals", authRes.user.id, "pdf");
  const origin = new URL(request.url).origin;
  const presigned = await createPresignedUploadUrl({
    key,
    contentType: "application/pdf",
    expiresInSeconds: 300,
    origin,
  });

  return NextResponse.json(presigned, { status: 200 });
}
