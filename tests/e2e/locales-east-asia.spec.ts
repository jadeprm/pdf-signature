import { test, expect } from "@playwright/test";

test.describe("Phase 4: East Asian locales (zh-Hans, zh-Hant, ja, ko)", () => {
  test("zh-Hans, zh-Hant, ja, ko render localized copy, noindex draft metadata, zero multi-MB CJK font downloads, and zero overflow", async ({
    page,
  }) => {
    const oversizedFontUrls: string[] = [];
    page.on("response", async (res) => {
      const url = res.url();
      if (/\.(woff2?|ttf|otf)(\?|$)/i.test(url)) {
        const len = Number(res.headers()["content-length"] || 0);
        // CJK UI uses system font stacks; disallow any multi-MB (> 500 KB) font download
        if (len > 500_000) {
          oversizedFontUrls.push(`${url} (${len} bytes)`);
        }
      }
    });

    for (const loc of ["zh-Hans", "zh-Hant", "ja", "ko"] as const) {
      await page.goto(`/${loc}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator(`[lang="${loc}"]`).first()).toBeVisible();
      await expect(page.locator(`[lang="${loc}"]`).first()).toHaveAttribute("dir", "ltr");

      const robots = await page.locator('meta[name="robots"]').getAttribute("content");
      expect(robots).toContain("noindex");

      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
      );
      expect(overflow).toBe(false);
    }

    expect(oversizedFontUrls).toEqual([]);
  });

  test("ja and ko editor and sign-pdf landing load cleanly without overflow", async ({ page }) => {
    for (const loc of ["ja", "ko"] as const) {
      await page.goto(`/${loc}/sign-pdf`, { waitUntil: "domcontentloaded" });
      await expect(page.locator(`[lang="${loc}"]`).first()).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
      );
      expect(overflow).toBe(false);

      await page.goto(`/editor?lang=${loc}`, { waitUntil: "domcontentloaded" });
      await expect(page.locator(`[lang="${loc}"]`).first()).toBeVisible();
    }
  });

  test("draft East Asian locales never appear in sitemap.xml", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.ok()).toBe(true);
    const xml = await res.text();
    for (const loc of ["zh-Hans", "zh-Hant", "ja", "ko"]) {
      expect(xml).not.toMatch(new RegExp(`/${loc}(?:/|<)`));
    }
  });
});
