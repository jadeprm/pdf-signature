import { test, expect } from "@playwright/test";
import { PDFDocument, StandardFonts } from "pdf-lib";
import fs from "node:fs";
import path from "node:path";

async function makePdf(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const p = doc.addPage([595, 842]);
  p.drawText("Approval Agreement E2E", { x: 60, y: 760, size: 18, font });
  p.drawText("Signature: ______________________", { x: 60, y: 240, size: 12, font });
  return Buffer.from(await doc.save());
}

test.describe("Phase 3 — Recipient signing (/s/[token]) & Owner Dashboard", () => {
  test("completes recipient signing without login and displays completed doc on dashboard", async ({
    page,
  }, testInfo) => {
    const senderEmail = `owner-${Date.now()}-${testInfo.project.name}@example.com`;
    const authRes = await page.request.post("/api/dev-auth", {
      data: { email: senderEmail, name: "วิชัย ผู้ส่ง" },
    });
    expect(authRes.ok()).toBe(true);

    // Presign + PUT + create + send via API so we get the recipient token URL
    const presignRes = await page.request.post("/api/documents/presign");
    expect(presignRes.ok()).toBe(true);
    const presigned = (await presignRes.json()) as { url: string; key: string };

    const pdfBuf = await makePdf();
    const putRes = await page.request.put(presigned.url, {
      headers: { "content-type": "application/pdf" },
      data: pdfBuf,
    });
    expect(putRes.ok()).toBe(true);

    const createRes = await page.request.post("/api/documents", {
      data: {
        title: "บันทึกข้อตกลงทดสอบ Phase 3",
        message: "กรุณาตรวจสอบและลงนามครับ",
        originalKey: presigned.key,
        orderMode: "parallel",
        expiryDays: 14,
        reminderMode: "off",
        requireOtp: false,
        recipients: [
          {
            name: "นิภา ผู้รับลงนาม",
            email: "nipa@example.com",
            role: "signer",
            signingOrder: 1,
          },
        ],
        fields: [
          {
            recipientIndex: 0,
            kind: "signature",
            page: 1,
            x: 0.45,
            y: 0.65,
            w: 0.28,
            h: 0.09,
            required: true,
          },
          {
            recipientIndex: 0,
            kind: "date",
            page: 1,
            x: 0.45,
            y: 0.76,
            w: 0.22,
            h: 0.045,
            required: true,
            dateFormat: "th",
          },
        ],
      },
    });
    expect(createRes.ok()).toBe(true);
    const created = (await createRes.json()) as { id: string };

    const sendRes = await page.request.post(`/api/documents/${created.id}/send`, {
      data: { turnstileToken: "dev-turnstile-ok" },
    });
    expect(sendRes.ok()).toBe(true);
    const sent = (await sendRes.json()) as {
      dispatched: Array<{ devSignUrl?: string }>;
    };
    const signUrl = sent.dispatched[0]?.devSignUrl;
    expect(signUrl).toBeTruthy();

    // Open signing link (no account required, zero ads)
    const signPath = new URL(signUrl!).pathname;
    await page.goto(signPath, { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("verified-sender-banner")).toContainText(
      senderEmail,
      { timeout: 15000 }
    );

    // Click guided "ถัดไป" to open signature modal
    await page.getByTestId("guided-next-btn").click();
    const sigCanvas = page.getByTestId("sig-draw-canvas");
    await expect(sigCanvas).toBeVisible();
    const box = await sigCanvas.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.move(box.x + 30, box.y + 85);
      await page.mouse.down();
      await page.mouse.move(box.x + 150, box.y + 45, { steps: 5 });
      await page.mouse.move(box.x + 230, box.y + 100, { steps: 5 });
      await page.mouse.up();
    }
    await page.getByTestId("sig-confirm-btn").click();

    await page.getByTestId("consent-checkbox").check();

    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      fs.mkdirSync(process.env.CAPTURE_WALKTHROUGH_DIR, { recursive: true });
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `phase3-sign-${testInfo.project.name}.png`
        ),
      });
    }

    await page.getByTestId("sign-submit-btn").click();
    await expect(page.getByTestId("sign-done-card")).toBeVisible({
      timeout: 15000,
    });

    // Open owner dashboard and document detail
    await page.goto(`/dashboard/${created.id}`, { waitUntil: "domcontentloaded" });
    await expect(page.getByTestId("detail-status-badge")).toContainText(
      "completed",
      { timeout: 15000 }
    );
    await expect(page.getByTestId("download-final-btn")).toBeVisible();

    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `phase3-dashboard-${testInfo.project.name}.png`
        ),
      });
    }
  });
});
