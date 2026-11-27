import { describe, it, expect } from "vitest";
import { buildSecurityHeaders, isNoAdRoute } from "@/lib/security/headers";

describe("Route-aware strict CSP and security headers", () => {
  it("identifies all private/app routes as no-ad routes", () => {
    for (const p of [
      "/editor",
      "/s/abc123",
      "/dashboard",
      "/dashboard/new",
      "/admin",
      "/admin/stats",
      "/th/login",
      "/en/login",
      "/api/documents",
    ]) {
      expect(isNoAdRoute(p)).toBe(true);
      const h = buildSecurityHeaders(p);
      expect(h["Content-Security-Policy"]).not.toContain("googlesyndication");
      expect(h["Content-Security-Policy"]).not.toContain("doubleclick");
      expect(h["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
      expect(h["Strict-Transport-Security"]).toContain("max-age=");
      expect(h["Referrer-Policy"]).toBe("strict-origin-when-cross-origin");
      expect(h["X-Content-Type-Options"]).toBe("nosniff");
    }
  });

  it("allows narrowly scoped AdSense origins only on marketing content routes", () => {
    const h = buildSecurityHeaders("/th");
    expect(isNoAdRoute("/th")).toBe(false);
    expect(h["Content-Security-Policy"]).toContain(
      "https://pagead2.googlesyndication.com"
    );
    expect(h["Content-Security-Policy"]).toContain("frame-ancestors 'none'");
  });
});
