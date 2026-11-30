import { test, expect } from "@playwright/test";
import path from "node:path";

test.describe("Phase 8: Local SEO landing pages, templates, guides & RSS feeds", () => {
  test("country landing pages render HowTo + FAQPage JSON-LD, noindex, and zero leaked [[LEGAL REVIEW]] markers", async ({
    page,
  }) => {
    const sampleRoutes = [
      "/hi/tools/self-attest-copy",
      "/ur/tools/cnic-copy-attestation",
      "/bn/tools/attested-copy-bangla",
      "/zh-Hans/tools/cross-page-seal-cn",
      "/zh-Hant/tools/roc-date-pdf",
      "/ja/tools/ringi-approval-boxes",
      "/ko/tools/pdf-stamp-kr",
    ];

    for (const route of sampleRoutes) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      const html = await page.content();
      expect(html).not.toContain("[[LEGAL REVIEW");
      expect(html).not.toContain("[[VERIFY");
      expect(html).toContain('"@type":"HowTo"');
      expect(html).toContain('"@type":"FAQPage"');

      const robots = await page.locator('meta[name="robots"]').getAttribute("content");
      expect(robots).toContain("noindex");
    }

    // Capture Phase 8 local SEO landing screenshots (ja + ko + hi)
    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      const isMobile = (page.viewportSize()?.width ?? 1440) < 768;
      const w = isMobile ? 390 : 1440;
      await page.setViewportSize({ width: w, height: isMobile ? 844 : 900 });
      await page.goto("/ja/tools/ringi-approval-boxes", { waitUntil: "domcontentloaded" });
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `playdf-p8-ja-tool-${w}.png`
        ),
      });
    }
  });

  test("country fill-and-sign template generates a client-side PDF and launches /editor", async ({
    page,
  }) => {
    await page.goto("/ja/templates/jp-ringisho", { waitUntil: "networkidle" });
    const html = await page.content();
    expect(html).not.toContain("[[LEGAL REVIEW");

    // Dismiss cookie banner on narrow phone viewports so it never covers the CTA
    const necessaryBtn = page.locator('[data-testid="cookie-necessary-btn"]');
    if (await necessaryBtn.isVisible().catch(() => false)) {
      await necessaryBtn.dispatchEvent("click");
    }

    const launchBtn = page.locator('[data-testid="launch-template-editor-btn"]');
    await launchBtn.scrollIntoViewIfNeeded();
    await launchBtn.click();
    await page.waitForURL(/\/editor\?lang=ja/, { timeout: 15000 });
    await expect(page.locator('[data-testid="pdf-page-sheet"]')).toBeVisible({
      timeout: 15000,
    });
  });

  test("RSS 2.0 feed serves valid XML for ko and en", async ({ request }) => {
    for (const loc of ["ko", "en"] as const) {
      const res = await request.get(`/${loc}/guides/rss.xml`);
      expect(res.ok()).toBe(true);
      expect(res.headers()["content-type"]).toContain("application/rss+xml");
      const xml = await res.text();
      expect(xml).toContain('<rss version="2.0">');
      expect(xml).toContain("<channel>");
    }
  });
});
