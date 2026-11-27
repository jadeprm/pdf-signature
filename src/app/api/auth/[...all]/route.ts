import { NextResponse } from "next/server";
import { toNextJsHandler } from "better-auth/next-js";
import { getAuth } from "@/lib/auth";
import { isAuthBackendConfigured } from "@/lib/env";
import { verifyTurnstileToken } from "@/lib/security/turnstile";
import { extractClientIp } from "@/lib/security/sanitize";

const TURNSTILE_PROTECTED_AUTH_PATHS = [
  "/api/auth/sign-in/magic-link",
  "/api/auth/sign-up/email",
];

function unavailableResponse() {
  return NextResponse.json(
    {
      error: "SERVICE_UNAVAILABLE",
      message: "Authentication service is temporarily unavailable.",
    },
    { status: 503 }
  );
}

export async function GET(request: Request) {
  if (!isAuthBackendConfigured()) {
    return unavailableResponse();
  }
  try {
    const { GET: handler } = toNextJsHandler(getAuth());
    return await handler(request);
  } catch (err) {
    console.error(
      "[api/auth GET] failed:",
      err instanceof Error ? err.message : "unknown"
    );
    return unavailableResponse();
  }
}

export async function POST(request: Request) {
  if (!isAuthBackendConfigured()) {
    return unavailableResponse();
  }

  const pathname = new URL(request.url).pathname;
  if (TURNSTILE_PROTECTED_AUTH_PATHS.some((p) => pathname.startsWith(p))) {
    const token = request.headers.get("x-turnstile-token");
    const ip = extractClientIp(request.headers);
    const ts = await verifyTurnstileToken(token, ip);
    if (!ts.ok) {
      const status = ts.error === "TURNSTILE_NOT_CONFIGURED" ? 503 : 400;
      return NextResponse.json(
        {
          error: ts.error || "TURNSTILE_FAILED",
          message:
            ts.error === "TURNSTILE_NOT_CONFIGURED"
              ? "Bot protection is temporarily unavailable. Please try again later."
              : "Please complete the bot verification check.",
        },
        { status }
      );
    }
  }

  try {
    const { POST: handler } = toNextJsHandler(getAuth());
    return await handler(request);
  } catch (err) {
    console.error(
      "[api/auth POST] failed:",
      err instanceof Error ? err.message : "unknown"
    );
    return unavailableResponse();
  }
}
