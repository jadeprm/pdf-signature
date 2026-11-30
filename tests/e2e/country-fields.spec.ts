import { test, expect } from "@playwright/test";
import path from "node:path";
import { PDFDocument } from "pdf-lib";

async function makeSamplePdfBuffer(): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  const bytes = await pdf.save();
  return Buffer.from(bytes);
}

test.describe("Phase 5: Country field kinds (place, seal, thumb) & regional dates", () => {
  test("places place, thumb (print-only), and regional Devanagari date fields and downloads locally with zero upload", async ({
    page,
  }) => {
    const uploadUrls: string[] = [];
    page.on("request", (req) => {
      if (req.method() === "POST" || req.method() === "PUT") {
        uploadUrls.push(`${req.method()} ${req.url()}`);
      }
    });

    await page.goto("/editor?lang=hi", { waitUntil: "domcontentloaded" });
    const pdfBuffer = await makeSamplePdfBuffer();
    await page.locator('[data-testid="pdf-file-input"]').setInputFiles({
      name: "india-form.pdf",
      mimeType: "application/pdf",
      buffer: pdfBuffer,
    });
    const sheet = page.locator('[data-testid="pdf-page-sheet"]');
    await expect(sheet).toBeVisible({ timeout: 15000 });

    const isMobile = (page.viewportSize()?.width ?? 1440) < 768;
    const pickTool = async (toolTestId: string) => {
      if (isMobile) {
        await page.locator('[data-testid="mobile-open-sheet-btn"]').click();
        await page.locator(`[data-testid="mobile-tools-sheet"] [data-testid="${toolTestId}"]`).click();
      } else {
        await page.locator(`aside [data-testid="${toolTestId}"]`).click();
      }
    };

    const box = await sheet.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;

    // 1. Place a "place" field
    await pickTool("tool-place");
    await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.3);
    await expect(page.locator('[data-testid="placed-field-place"]')).toBeVisible();

    // 2. Place a "thumb" print-only box
    await pickTool("tool-thumb");
    await page.mouse.click(box.x + box.width * 0.65, box.y + box.height * 0.35);
    await expect(page.locator('[data-testid="placed-field-thumb"]')).toBeVisible();

    // 3. Place a "date" field and verify regional selector + Devanagari numeral toggle
    await pickTool("tool-date");
    await page.mouse.click(box.x + box.width * 0.3, box.y + box.height * 0.55);
    await expect(page.locator('[data-testid="placed-field-date"]')).toBeVisible();

    if (!isMobile) {
      await page.locator('[data-testid="numeral-deva"]').click();
      await expect(page.locator('[data-testid="placed-field-date"]')).toContainText(/[०-९]/);
    }

    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      const width = isMobile ? 390 : 1440;
      await page.setViewportSize({ width, height: isMobile ? 844 : 900 });
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `playdf-p5-editor-hi-${width}.png`
        ),
      });
    }

    // 4. Download flattened PDF locally and verify zero upload requests
    const downloadPromise = page.waitForEvent("download");
    if (isMobile) {
      await page.locator('[data-testid="mobile-bar-download-btn"]').click();
    } else {
      await page.locator('[data-testid="download-signed-pdf-btn"]').click();
    }
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toContain("-signed.pdf");
    expect(uploadUrls).toEqual([]);
  });
});
