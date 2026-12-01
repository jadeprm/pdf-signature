import { test, expect } from "@playwright/test";

test.describe("Internationalization, locale suggestion & RTL pseudo-locale", () => {
  test("root resolves to English default (/en) and language switcher persists cookie", async ({
    page,
    context,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // Switch to Thai via switcher and verify cookie persistence
    // 2 locales = toggle button; > 2 locales (e.g. NEXT_PUBLIC_LOCALES_ENABLED=all) = <select>
    const switcher = page.getByTestId("locale-switcher");
    if ((await switcher.evaluate((el) => el.tagName)) === "SELECT") {
      await switcher.selectOption("th");
    } else {
      await switcher.click();
    }
    await expect(page).toHaveURL(/\/th$/);
    const cookies = await context.cookies();
    const localeCookie = cookies.find((c) => c.name === "playdf_locale");
    expect(localeCookie?.value).toBe("th");

    // Visiting root again honors the user's saved locale choice
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/th$/);
  });

  test("Accept-Language suggestion banner offers switching without auto-redirecting", async ({
    browser,
  }) => {
    const ctx = await browser.newContext({ locale: "th-TH" });
    const page = await ctx.newPage();

    await page.goto("/en", { waitUntil: "domcontentloaded" });
    // Must stay on /en (no forced auto-redirect)
    await expect(page).toHaveURL(/\/en$/);
    const banner = page.getByTestId("locale-suggestion-banner");
    await expect(banner).toBeVisible();

    // Clicking switch navigates to /th and hides banner
    await page.getByTestId("locale-banner-switch").click();
    await expect(page).toHaveURL(/\/th$/);
    await expect(banner).toHaveCount(0);

    await ctx.close();
  });

  test("RTL pseudo-locale renders cleanly with dir=rtl and zero horizontal overflow", async ({
    page,
  }) => {
    await page.goto("/en?dir=rtl", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth - window.innerWidth;
    });
    expect(overflow).toBeLessThanOrEqual(2);

    await page.goto("/en/sign-pdf?dir=rtl", { waitUntil: "domcontentloaded" });
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    const overflowSign = await page.evaluate(() => {
      return document.documentElement.scrollWidth - window.innerWidth;
    });
    expect(overflowSign).toBeLessThanOrEqual(2);
  });
});
