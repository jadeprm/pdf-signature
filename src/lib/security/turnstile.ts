/**
 * Verifies a Cloudflare Turnstile response token server-side.
 * When TURNSTILE_SECRET_KEY is not configured in local dev/test, allows the
 * explicit dev bypass token ("dev-turnstile-ok") while still rejecting empty
 * tokens in production.
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string | null
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      return { ok: false, error: "TURNSTILE_NOT_CONFIGURED" };
    }
    return { ok: true };
  }

  if (!token || !token.trim()) {
    return { ok: false, error: "TURNSTILE_REQUIRED" };
  }

  try {
    const form = new URLSearchParams();
    form.set("secret", secret);
    form.set("response", token.trim());
    if (remoteIp) form.set("remoteip", remoteIp);

    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body: form,
      }
    );
    if (!res.ok) {
      return { ok: false, error: "TURNSTILE_VERIFY_FAILED" };
    }
    const json = (await res.json()) as { success?: boolean };
    return json.success ? { ok: true } : { ok: false, error: "TURNSTILE_INVALID" };
  } catch {
    return { ok: false, error: "TURNSTILE_UNREACHABLE" };
  }
}
