import { test, expect } from "@playwright/test";

test.describe("P1 International, Consent, SEO & Security Hardening", () => {
  test("P1-1: crawler on / is never redirected to /th; /th/login has localized Thai title; x-default -> /en", async ({
    request,
    page,
  }) => {
    const crawlerRes = await request.get("/", {
      maxRedirects: 0,
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
        "accept-language": "th-TH,th;q=0.9",
      },
    });
    expect([307, 308]).toContain(crawlerRes.status());
    expect(crawlerRes.headers()["location"]).toMatch(/\/en$/);

    const humanThRes = await request.get("/", {
      maxRedirects: 0,
      headers: {
        "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
        "accept-language": "th-TH,th;q=0.9,en;q=0.5",
      },
    });
    expect([307, 308]).toContain(humanThRes.status());
    expect(humanThRes.headers()["location"]).toMatch(/\/th$/);

    await page.goto("/th/login", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveTitle(/เข้าสู่ระบบ/);

    await page.goto("/en", { waitUntil: "domcontentloaded" });
    const xDefault = await page
      .locator('link[rel="alternate"][hreflang="x-default"]')
      .getAttribute("href");
    expect(xDefault).toMatch(/\/en$/);
  });

  test("P1-2: consent banner has Accept all, Necessary only, Settings modal, footer reopen, and does not cover primary CTA", async ({
    page,
  }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });

    const banner = page.getByTestId("pdpa-cookie-banner");
    await expect(banner).toBeVisible();
    await expect(page.getByTestId("cookie-accept-all-btn")).toBeVisible();
    await expect(page.getByTestId("cookie-necessary-btn")).toBeVisible();
    await expect(page.getByTestId("cookie-settings-btn")).toBeVisible();

    // Banner must not overlap the primary Hero CTA button
    const ctaBox = await page.getByTestId("hero-self-sign-cta").boundingBox();
    const bannerBox = await banner.boundingBox();
    expect(ctaBox).not.toBeNull();
    expect(bannerBox).not.toBeNull();
    if (ctaBox && bannerBox) {
      const overlaps =
        ctaBox.y < bannerBox.y + bannerBox.height &&
        ctaBox.y + ctaBox.height > bannerBox.y;
      expect(overlaps).toBe(false);
    }

    // Choose Necessary only -> banner closes & stores non-personalized preference
    await page.getByTestId("cookie-necessary-btn").click();
    await expect(banner).toHaveCount(0);
    const stored = await page.evaluate(() =>
      localStorage.getItem("playdf_consent_v2")
    );
    expect(stored).toContain('"mode":"necessary"');
    expect(stored).toContain('"personalizedAds":false');

    // Verify one-time legacy key migration in browser
    await page.evaluate(() => {
      localStorage.removeItem("playdf_consent_v2");
      localStorage.setItem(
        "sealdee_consent_v2",
        JSON.stringify({ mode: "necessary", personalizedAds: false, updatedAt: "2026-11-28T00:00:00Z" })
      );
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await expect
      .poll(() =>
        page.evaluate(() => localStorage.getItem("playdf_consent_v2"))
      )
      .toContain('"mode":"necessary"');
    const oldKeyAfter = await page.evaluate(() =>
      localStorage.getItem("sealdee_consent_v2")
    );
    expect(oldKeyAfter).toBeNull();

    // Reopen settings via footer "Cookie settings" button
    await page.getByTestId("footer-cookie-settings-btn").click();
    await expect(page.getByTestId("cookie-personalized-toggle")).toBeVisible();
    await page.getByTestId("cookie-save-settings-btn").click();
    await expect(page.getByTestId("cookie-personalized-toggle")).toHaveCount(0);
  });

  test("P1-3: homepage has Organization, WebSite, FAQPage JSON-LD with inLanguage and rich content", async ({
    page,
  }) => {
    await page.goto("/en", { waitUntil: "domcontentloaded" });
    const ldScripts = await page
      .locator('script[type="application/ld+json"]')
      .allTextContents();
    const types = ldScripts.map((raw) => JSON.parse(raw)["@type"]);
    expect(types).toContain("Organization");
    expect(types).toContain("WebSite");
    expect(types).toContain("FAQPage");
    for (const raw of ldScripts) {
      expect(JSON.parse(raw).inLanguage).toBeTruthy();
    }
    const wordCount = await page.evaluate(
      () => document.body.innerText.trim().split(/\s+/).length
    );
    expect(wordCount).toBeGreaterThan(350);
  });

  test("P1-4..P1-7: HSTS on /th & /en, zero wildcard CORS on HTML, and /.well-known/security.txt exists", async ({
    request,
  }) => {
    for (const path of ["/en", "/th", "/editor"]) {
      const res = await request.get(path);
      expect(res.status()).toBe(200);
      const h = res.headers();
      expect(h["strict-transport-security"]).toContain("max-age=63072000");
      expect(h["x-frame-options"]).toBe("DENY");
      expect(h["x-content-type-options"]).toBe("nosniff");
      expect(h["access-control-allow-origin"]).toBeUndefined();
    }

    const secTxt = await request.get("/.well-known/security.txt");
    expect(secTxt.status()).toBe(200);
    const body = await secTxt.text();
    expect(body).toContain("Contact:");
    expect(body).toContain("Expires:");
  });
});
