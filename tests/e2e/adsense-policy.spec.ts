import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

test.describe("Phase 4 — Policy-safe AdSense, Draft Gates & SEO", () => {
  test("verifies AdSense script & ad slots are completely absent on private/app/404 routes", async ({
    page,
  }) => {
    const noAdRoutes = [
      "/editor",
      "/editor/compress",
      "/editor/merge",
      "/editor/split",
      "/editor/rotate",
      "/editor/organize",
      "/editor/pdf-to-images",
      "/editor/images-to-pdf",
      "/editor/watermark",
      "/editor/page-numbers",
      "/editor/protect",
      "/editor/unlock",
      "/editor/ocr",
      "/editor/pdf-to-word",
      "/editor/pdf-to-excel",
      "/s/nonexistent-token-check",
      "/dashboard",
      "/th/login",
      "/en/login",
      "/this-route-does-not-exist-404",
    ];

    for (const route of noAdRoutes) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      const adScripts = await page
        .locator('script[src*="googlesyndication"], script[src*="adsbygoogle"], #google-adsense-loader')
        .count();
      expect(adScripts, `AdSense script leaked on ${route}`).toBe(0);

      const adSlots = await page.getByTestId("ad-slot").count();
      expect(adSlots, `AdSlot rendered on ${route}`).toBe(0);
    }
  });

  test("verifies draft content pages show review banner, zero ads, and are excluded from sitemap.xml", async ({
    page,
  }, testInfo) => {
    // 1. Check draft tool landing page & draft MDX guide
    for (const route of [
      "/th/sign-pdf",
      "/th/guides/sign-pdf-on-phone",
      "/th/privacy",
    ]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      await expect(page.getByTestId("draft-review-banner")).toBeVisible();
      await expect(page.getByTestId("ad-slot")).toHaveCount(0);
      const adScripts = await page
        .locator('script[src*="googlesyndication"], #google-adsense-loader')
        .count();
      expect(adScripts).toBe(0);
    }

    // Expanded homepage is marked draft until manual review -> banner shown & zero ads
    await page.goto("/th", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("draft-review-banner")).toBeVisible();
    await expect(page.getByTestId("ad-slot")).toHaveCount(0);
    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      fs.mkdirSync(process.env.CAPTURE_WALKTHROUGH_DIR, { recursive: true });
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `phase4-home-${testInfo.project.name}.png`
        ),
        fullPage: false,
      });
    }

    await page.goto("/th/guides/sign-pdf-on-phone", {
      waitUntil: "domcontentloaded",
    });
    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `phase4-guide-draft-${testInfo.project.name}.png`
        ),
        fullPage: false,
      });
    }

    // 2. Verify sitemap.xml excludes ALL draft pages
    const sitemapRes = await page.request.get("/sitemap.xml");
    expect(sitemapRes.ok()).toBe(true);
    const sitemapXml = await sitemapRes.text();
    expect(sitemapXml).toContain("<urlset");
    expect(sitemapXml).not.toContain("/guides/sign-pdf-on-phone");
    expect(sitemapXml).not.toContain("/privacy");
    expect(sitemapXml).not.toContain("/sign-pdf");

    // 3. Verify robots.txt allows Mediapartners-Google and disallows private paths
    const robotsRes = await page.request.get("/robots.txt");
    expect(robotsRes.ok()).toBe(true);
    const robotsTxt = await robotsRes.text();
    expect(robotsTxt).toContain("Mediapartners-Google");
    expect(robotsTxt).toContain("/editor");
    expect(robotsTxt).toContain("/s/");
    expect(robotsTxt).toContain("/dashboard");
  });
});
