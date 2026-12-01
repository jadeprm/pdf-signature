import { describe, expect, it } from "vitest";
import { buildSecurityHeaders, isNoAdRoute } from "@/lib/security/headers";

describe("P1-4..P1-6: Nonce-based CSP, HSTS, and route isolation", () => {
  it("classifies private and app routes as no-ad", () => {
    expect(isNoAdRoute("/editor")).toBe(true);
    expect(isNoAdRoute("/s/abc123")).toBe(true);
    expect(isNoAdRoute("/dashboard")).toBe(true);
    expect(isNoAdRoute("/dashboard/new")).toBe(true);
    expect(isNoAdRoute("/admin")).toBe(true);
    expect(isNoAdRoute("/th/login")).toBe(true);
    expect(isNoAdRoute("/en/login")).toBe(true);
    for (const loc of ["hi", "bn", "ur", "zh-Hans", "zh-Hant", "ja", "ko"]) {
      expect(isNoAdRoute(`/${loc}/login`)).toBe(true);
    }
    expect(isNoAdRoute("/attest")).toBe(true);
    expect(isNoAdRoute("/en/login-help")).toBe(false);
    expect(isNoAdRoute("/en")).toBe(false);
    expect(isNoAdRoute("/th/sign-pdf")).toBe(false);
  });

  it("uses nonce + strict-dynamic without unsafe-inline in production script-src", () => {
    const prodMarketing = buildSecurityHeaders("/en", {
      nonce: "test-nonce-123",
      isDev: false,
    });
    const csp = prodMarketing["Content-Security-Policy"];
    const scriptDirective = csp
      .split(";")
      .map((s) => s.trim())
      .find((s) => s.startsWith("script-src "));

    expect(scriptDirective).toContain("'nonce-test-nonce-123'");
    expect(scriptDirective).toContain("'strict-dynamic'");
    expect(scriptDirective).not.toContain("'unsafe-inline'");
    expect(csp).toContain("pagead2.googlesyndication.com");
    expect(prodMarketing["Strict-Transport-Security"]).toContain("max-age=63072000");
    expect(prodMarketing["X-Frame-Options"]).toBe("DENY");
  });

  it("restricts /editor to zero ad domains and connect-src 'self' blob: only", () => {
    const editorHeaders = buildSecurityHeaders("/editor", {
      nonce: "editor-nonce-456",
      isDev: false,
    });
    const csp = editorHeaders["Content-Security-Policy"];
    expect(csp).not.toContain("googlesyndication");
    expect(csp).not.toContain("doubleclick");
    expect(csp).not.toContain("fundingchoicesmessages");
    expect(csp).not.toContain("r2.cloudflarestorage.com");
    expect(csp).toContain("connect-src 'self' blob:;");
    expect(csp).toContain("'nonce-editor-nonce-456'");
    expect(csp).toContain("'strict-dynamic'");
    expect(csp).toContain("'wasm-unsafe-eval'");
  });

  it("allows R2 & Turnstile on /s/* and /dashboard without any ad domains", () => {
    const signHeaders = buildSecurityHeaders("/s/token123", {
      nonce: "sign-nonce-789",
      isDev: false,
    });
    const csp = signHeaders["Content-Security-Policy"];
    expect(csp).not.toContain("googlesyndication");
    expect(csp).toContain("r2.cloudflarestorage.com");
    expect(csp).toContain("challenges.cloudflare.com");
  });
});
