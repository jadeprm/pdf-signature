import { test, expect } from "@playwright/test";

test.describe("P0 Launch Blockers verification", () => {
  test("GET /api/health returns boolean service map without secrets", async ({
    request,
  }) => {
    const res = await request.get("/api/health");
    expect([200, 503]).toContain(res.status());
    const json = (await res.json()) as Record<string, unknown>;
    expect(typeof json.ok).toBe("boolean");
    expect(typeof json.db).toBe("boolean");
    expect(typeof json.storage).toBe("boolean");
    expect(typeof json.email).toBe("boolean");
    expect(Object.keys(json).sort()).toEqual(["db", "email", "ok", "storage"]);
  });

  test("unauthenticated /dashboard redirects to /<locale>/login?next=%2Fdashboard and /api/documents returns 401", async ({
    page,
    request,
  }) => {
    const apiRes = await request.get("/api/documents");
    expect(apiRes.status()).toBe(401);

    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/(en|th)\/login\?next=%2Fdashboard/);
  });

  test("dashboard error state never shows empty state at the same time", async ({
    page,
    request,
  }) => {
    const loginRes = await request.post("/api/dev-auth", {
      data: { email: "p0-dash-test@example.com", name: "Dash Test" },
    });
    expect(loginRes.ok()).toBe(true);
    const setCookie = loginRes.headers()["set-cookie"] || "";
    const sessionToken = setCookie.match(/better-auth\.session_token=([^;]+)/)?.[1];
    if (sessionToken) {
      await page.context().addCookies([
        {
          name: "better-auth.session_token",
          value: sessionToken,
          url: "http://127.0.0.1:3100",
        },
      ]);
    }

    await page.route("**/api/documents*", (route) =>
      route.fulfill({
        status: 503,
        contentType: "application/json",
        body: JSON.stringify({ error: "SERVICE_UNAVAILABLE" }),
      })
    );

    await page.goto("/dashboard", { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("dashboard-error-state")).toBeVisible();
    await expect(page.getByTestId("dashboard-empty-state")).toHaveCount(0);
  });

  test("login page never shows Turnstile dev mode badge and rendered HTML has zero [BRAND] or [[LEGAL REVIEW]]", async ({
    page,
  }) => {
    for (const path of ["/en", "/th", "/en/privacy", "/th/privacy", "/en/login", "/th/login"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const bodyText = await page.locator("body").innerText();
      expect(bodyText).not.toContain("[BRAND]");
      expect(bodyText).not.toContain("[DOMAIN]");
      expect(bodyText).not.toMatch(/\[\[(?:LEGAL\s+)?REVIEW/i);
      expect(bodyText).not.toContain("Turnstile anti-bot ready (dev mode)");
    }
  });
});
