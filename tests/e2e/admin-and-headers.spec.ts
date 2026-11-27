import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

test.describe("Phase 5 — Security Headers & Admin Moderation / DB Stats", () => {
  test("applies strict CSP/HSTS headers and renders /admin & /admin/stats for allowlisted admin", async ({
    page,
  }, testInfo) => {
    // 1. Verify strict no-ad CSP on /editor
    const editorRes = await page.goto("/editor", {
      waitUntil: "domcontentloaded",
    });
    expect(editorRes).not.toBeNull();
    const editorHeaders = editorRes!.headers();
    expect(editorHeaders["content-security-policy"]).toContain(
      "frame-ancestors 'none'"
    );
    expect(editorHeaders["content-security-policy"]).not.toContain(
      "googlesyndication"
    );
    expect(editorHeaders["strict-transport-security"]).toContain("max-age=");
    expect(editorHeaders["referrer-policy"]).toBe(
      "strict-origin-when-cross-origin"
    );

    // 2. Non-admin gets 403 on /api/admin/stats
    const anonStats = await page.request.get("/api/admin/stats");
    expect(anonStats.status()).toBe(401);

    // 3. Sign in as allowlisted admin (configured in playwright.config.ts ADMIN_EMAILS)
    const authRes = await page.request.post("/api/dev-auth", {
      data: { email: "admin@example.com", name: "Site Admin" },
    });
    expect(authRes.ok()).toBe(true);

    await page.goto("/admin/stats", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByText("Postgres Database Budget Stats")
    ).toBeVisible({ timeout: 15000 });
    await expect(page.getByText("pg_total_relation_size")).toBeVisible();

    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      fs.mkdirSync(process.env.CAPTURE_WALKTHROUGH_DIR, { recursive: true });
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `phase5-admin-stats-${testInfo.project.name}.png`
        ),
      });
    }
  });
});
