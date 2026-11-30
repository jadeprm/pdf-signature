import { test, expect } from "@playwright/test";
import path from "node:path";
import { PDFDocument } from "pdf-lib";

async function makeSamplePdfBuffer(): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  return Buffer.from(await pdf.save());
}

test.describe("Phase 6: South Asian on-device attestation (zero network upload)", () => {
  test("India self-attest + Aadhaar masking, Pakistan CNIC (RTL), and Bangladesh NID run 100% locally", async ({
    page,
  }) => {
    const uploadRequests: string[] = [];
    page.on("request", (req) => {
      if (req.method() !== "GET" && req.method() !== "HEAD") {
        uploadRequests.push(`${req.method()} ${req.url()}`);
      }
    });

    const pdfBuf = await makeSamplePdfBuffer();

    // 1. India Self-Attest + Aadhaar masking + Purpose watermark
    await page.goto("/attest?mode=india&lang=hi", { waitUntil: "domcontentloaded" });
    await page.locator('[data-testid="attest-file-input"]').setInputFiles({
      name: "aadhaar-copy.pdf",
      mimeType: "application/pdf",
      buffer: pdfBuf,
    });
    const stage = page.locator('[data-testid="attest-preview-stage"]');
    await expect(stage).toBeVisible();

    await page.locator('[data-testid="aadhaar-mask-toggle"]').click();
    const box = await stage.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.3);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.55, box.y + box.height * 0.38);
      await page.mouse.up();
    }
    await expect(page.locator('[data-testid="aadhaar-mask-rect"]')).toHaveCount(1);

    await page.locator('[data-testid="attest-name-input"]').fill("श्रीमती प्रिया शर्मा");
    await page.locator('[data-testid="attest-place-input"]').fill("नई दिल्ली");
    await page.locator('[data-testid="attest-purpose-input"]').fill("Bank KYC");

    const isMobile = (page.viewportSize()?.width ?? 1440) < 768;
    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      const w = isMobile ? 390 : 1440;
      await page.setViewportSize({ width: w, height: isMobile ? 844 : 900 });
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `playdf-p6-attest-india-${w}.png`
        ),
      });
    }

    const dlPromise = page.waitForEvent("download");
    await page.locator('[data-testid="attest-download-btn"]').click();
    const dl = await dlPromise;
    expect(dl.suggestedFilename()).toContain("-india-attested.pdf");

    // 2. Pakistan CNIC RTL Urdu preset
    await page.goto("/attest?mode=pakistan&lang=ur", { waitUntil: "domcontentloaded" });
    await expect(page.locator('[lang="ur"]').first()).toHaveAttribute("dir", "rtl");
    await page.locator('[data-testid="attest-secondary-cal-toggle"]').check();

    // 3. Bangladesh NID সত্যায়িত preset
    await page.goto("/attest?mode=bangladesh&lang=bn", { waitUntil: "domcontentloaded" });
    await expect(page.locator('[lang="bn"]').first()).toBeVisible();
    await page.locator('[data-testid="attest-secondary-cal-toggle"]').check();

    expect(uploadRequests).toEqual([]);
  });
});
