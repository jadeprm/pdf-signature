import { describe, expect, it } from "vitest";
import { verifyTurnstileToken } from "@/lib/security/turnstile";

describe("P0-3: Turnstile production fail-closed behaviour", () => {
  it("fails closed in production when TURNSTILE_SECRET_KEY is missing", async () => {
    const res = await verifyTurnstileToken("dev-turnstile-ok", "1.2.3.4", {
      NODE_ENV: "production",
    } as unknown as NodeJS.ProcessEnv);
    expect(res.ok).toBe(false);
    expect(res.error).toBe("TURNSTILE_NOT_CONFIGURED");
  });

  it("rejects dev-turnstile-ok when a real secret key is configured", async () => {
    const res = await verifyTurnstileToken("dev-turnstile-ok", "1.2.3.4", {
      NODE_ENV: "development",
      TURNSTILE_SECRET_KEY: "real-secret-key",
    } as unknown as NodeJS.ProcessEnv);
    expect(res.ok).toBe(false);
    expect(res.error).toBe("TURNSTILE_REQUIRED");
  });

  it("allows dev bypass ONLY when NODE_ENV !== production and no secret key is configured", async () => {
    const res = await verifyTurnstileToken("", "127.0.0.1", {
      NODE_ENV: "test",
    } as unknown as NodeJS.ProcessEnv);
    expect(res.ok).toBe(true);
  });
});
