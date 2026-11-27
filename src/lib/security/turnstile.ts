/**
 * Verifies a Cloudflare Turnstile response token server-side.
 * - Dev bypass is ONLY permitted when NODE_ENV !== "production" AND no secret key is set.
 * - In production with no secret key, fails closed (TURNSTILE_NOT_CONFIGURED).
 * - Never accepts dev tokens in production or when a secret key is configured.
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string | null,
  env: NodeJS.ProcessEnv = process.env
): Promise<{ ok: boolean; error?: string }> {
  const secret = env.TURNSTILE_SECRET_KEY?.trim();
  const isProd = env.NODE_ENV === "production";

  if (!secret) {
    if (isProd) {
      return { ok: false, error: "TURNSTILE_NOT_CONFIGURED" };
    }
    return { ok: true };
  }

  if (!token || !token.trim() || token.trim() === "dev-turnstile-ok") {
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
    return json.success
      ? { ok: true }
      : { ok: false, error: "TURNSTILE_INVALID" };
  } catch {
    return { ok: false, error: "TURNSTILE_UNREACHABLE" };
  }
}
