import { describe, expect, it } from "vitest";
import { validateServerEnv, sanitizeSameOriginNext } from "@/lib/env";

describe("P0-1: startup env validation & safe ?next= sanitization", () => {
  it("lists missing production env variable names without exposing values", () => {
    const res = validateServerEnv({
      NODE_ENV: "production",
      NEXT_PUBLIC_SITE_URL: "https://sealdee.com",
      DATABASE_URL: "postgres://secret-user:super-secret-password@host/db",
    } as unknown as NodeJS.ProcessEnv);

    expect(res.ok).toBe(false);
    expect(res.missing).toContain("BETTER_AUTH_SECRET");
    expect(res.missing).toContain("R2_BUCKET_NAME");
    expect(res.missing).toContain("TURNSTILE_SECRET_KEY");
    expect(res.missing.join(" ")).not.toContain("super-secret-password");
  });

  it("sanitizes ?next= to strictly same-origin relative paths", () => {
    expect(sanitizeSameOriginNext("/dashboard")).toBe("/dashboard");
    expect(sanitizeSameOriginNext("/dashboard/new?step=2")).toBe(
      "/dashboard/new?step=2"
    );
    expect(sanitizeSameOriginNext("https://evil.com/phish")).toBe("/dashboard");
    expect(sanitizeSameOriginNext("//evil.com/phish")).toBe("/dashboard");
    expect(sanitizeSameOriginNext("/\\evil.com")).toBe("/dashboard");
    expect(sanitizeSameOriginNext(null)).toBe("/dashboard");
  });
});
