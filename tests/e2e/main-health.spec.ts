import { test, expect } from "@playwright/test";

/**
 * 2026-12 main health check (docs/qa/2026-12-main-health.md).
 * Run with NEXT_PUBLIC_LOCALES_ENABLED=all to cover every locale.
 */
const ALL_LOCALES = ["en", "th", "hi", "bn", "ur", "zh-Hans", "zh-Hant", "ja", "ko"];
const AD_SCRIPT =
  'script[src*="googlesyndication"], script[src*="adsbygoogle"], script[src*="fundingchoices"], #google-adsense-loader';

test.describe("main health: no ads on private routes in every locale", () => {
  test("login pages, editor, signing, dashboard load no ad script and send no-ad CSP", async ({
    page,
  }) => {
    const routes = [
      "/editor",
      "/s/nonexistent-token-check",
      "/dashboard",
      "/attest",
      ...ALL_LOCALES.map((l) => `/${l}/login`),
      ...ALL_LOCALES.map((l) => `/editor?lang=${l}`),
    ];
    const adRequests: string[] = [];
    page.on("request", (req) => {
      if (/googlesyndication|doubleclick|fundingchoices|adtrafficquality/.test(req.url())) {
        adRequests.push(req.url());
      }
    });

    for (const route of routes) {
      const res = await page.goto(route, { waitUntil: "domcontentloaded" });
      expect(await page.locator(AD_SCRIPT).count(), `ad script on ${route}`).toBe(0);
      expect(await page.getByTestId("ad-slot").count(), `ad slot on ${route}`).toBe(0);
      const csp = res?.headers()["content-security-policy"] || "";
      if (csp) {
        expect(csp, `ad host allowed by CSP on ${route}`).not.toContain(
          "pagead2.googlesyndication.com"
        );
      }
    }
    expect(adRequests, "ad network requests").toEqual([]);
  });
});
