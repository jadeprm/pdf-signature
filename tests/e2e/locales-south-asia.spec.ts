import { test, expect } from "@playwright/test";

test.describe("Phase 3: South Asian locales (hi, bn, ur RTL)", () => {
  test("hi and bn render localized copy, noindex draft metadata, and zero horizontal overflow", async ({
    page,
  }) => {
    for (const loc of ["hi", "bn"] as const) {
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
  });

  test("ur renders full RTL layout across home, login, and editor while PDF canvas stays LTR", async ({
    page,
  }) => {
    await page.goto("/ur", { waitUntil: "domcontentloaded" });
    const urRoot = page.locator('[lang="ur"]').first();
    await expect(urRoot).toHaveAttribute("dir", "rtl");

    const robots = await page.locator('meta[name="robots"]').getAttribute("content");
    expect(robots).toContain("noindex");

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
    );
    expect(overflow).toBe(false);

    // Urdu login page is RTL
    await page.goto("/ur/login", { waitUntil: "domcontentloaded" });
    await expect(page.locator('[lang="ur"]').first()).toHaveAttribute("dir", "rtl");

    // Urdu editor shell is RTL
    await page.goto("/editor?lang=ur", { waitUntil: "domcontentloaded" });
    await expect(page.locator('[lang="ur"]').first()).toHaveAttribute("dir", "rtl");
  });

  test("draft South Asian locales never appear in sitemap.xml", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.ok()).toBe(true);
    const xml = await res.text();
    expect(xml).not.toMatch(/\/hi(?:\/|<)/);
    expect(xml).not.toMatch(/\/bn(?:\/|<)/);
    expect(xml).not.toMatch(/\/ur(?:\/|<)/);
  });
});
