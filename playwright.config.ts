import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PLAYWRIGHT_PORT || 3100);
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: "list",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
  },
  projects: [
    {
      name: "desktop",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: "iphone-13",
      use: {
        browserName: "chromium",
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
        userAgent: devices["iPhone 13"].userAgent,
      },
    },
    {
      name: "pixel-7",
      use: {
        ...devices["Pixel 7"],
        hasTouch: true,
        isMobile: true,
      },
    },
  ],
  webServer: {
    command: `NEXT_PUBLIC_LOCALES_ENABLED=${process.env.NEXT_PUBLIC_LOCALES_ENABLED || ""} PGUSER=${process.env.USER || "postgres"} PGHOST=localhost PGPASSWORD="" PGDATABASE=pdf_sign_dev DATABASE_URL=postgres://${process.env.USER || "postgres"}@localhost:5432/pdf_sign_dev DB_DRIVER=pg ENABLE_DEV_AUTH=1 EMAIL_TRANSPORT=stub ADMIN_EMAILS=admin@example.com npm run dev -- --port ${PORT} --hostname 127.0.0.1`,
    url: `${BASE_URL}/en/sign-pdf`,
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
