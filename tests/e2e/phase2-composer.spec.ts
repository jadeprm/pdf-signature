import { test, expect } from "@playwright/test";
import { PDFDocument, StandardFonts } from "pdf-lib";
import fs from "node:fs";
import path from "node:path";

async function makePdf(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const p = doc.addPage([595, 842]);
  p.drawText("Service Agreement", { x: 60, y: 760, size: 18, font });
  p.drawText("Signature: ______________________", { x: 60, y: 240, size: 12, font });
  return Buffer.from(await doc.save());
}

test.describe("Phase 2 — Auth & Multi-recipient request composer", () => {
  test("renders login page cleanly and composes + sends a signature request", async ({
    page,
  }, testInfo) => {
    // 1. Verify login page has no ads and renders Google + Magic link
    await page.goto("/th/login", { waitUntil: "networkidle" });
    await expect(page.getByTestId("google-signin-btn")).toBeVisible();
    await expect(page.getByTestId("login-email-input")).toBeVisible();

    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      fs.mkdirSync(process.env.CAPTURE_WALKTHROUGH_DIR, { recursive: true });
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `phase2-login-${testInfo.project.name}.png`
        ),
      });
    }

    // 2. Establish verified dev session for E2E composer test
    const uniqueEmail = `sender-${Date.now()}-${testInfo.project.name}@example.com`;
    const authRes = await page.request.post("/api/dev-auth", {
      data: { email: uniqueEmail, name: "สมชาย ผู้ส่ง" },
    });
    expect(authRes.ok()).toBe(true);

    // 3. Open /dashboard/new, upload PDF via presigned PUT, add recipient, place field, send
    await page.goto("/dashboard/new", { waitUntil: "networkidle" });
    await expect(page.getByTestId("quota-badge")).toBeVisible();

    const pdfBuf = await makePdf();
    await page.getByTestId("request-pdf-input").setInputFiles({
      name: "service-agreement.pdf",
      mimeType: "application/pdf",
      buffer: pdfBuf,
    });

    await expect(page.getByTestId("step1-next-btn")).toBeEnabled({
      timeout: 15000,
    });
    await page.getByTestId("request-title-input").fill("สัญญาจ้างทดสอบ E2E");
    await page.getByTestId("step1-next-btn").click();

    await page.getByTestId("recipient-name-0").fill("สุดา ผู้ลงนาม");
    await page.getByTestId("recipient-email-0").fill("suda@example.com");
    await page.getByTestId("step2-next-btn").click();

    await expect(page.getByTestId("pdf-page-canvas")).toBeVisible({
      timeout: 15000,
    });

    const sheet = page.getByTestId("pdf-page-sheet");
    const box = await sheet.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.click(
        box.x + box.width * 0.45,
        box.y + box.height * 0.55
      );
    }
    await expect(page.getByTestId("placed-field-signature")).toBeVisible();

    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `phase2-composer-${testInfo.project.name}.png`
        ),
      });
    }

    await page.getByTestId("send-request-btn").click();
    await expect(
      page.getByText("ส่งคำขอลงนามเรียบร้อยแล้ว")
    ).toBeVisible({ timeout: 15000 });
  });
});
