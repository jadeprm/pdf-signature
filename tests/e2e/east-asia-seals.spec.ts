import { test, expect } from "@playwright/test";
import path from "node:path";
import { PDFDocument } from "pdf-lib";

async function make3PagePdf(): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  pdf.addPage([595, 842]);
  pdf.addPage([595, 842]);
  return Buffer.from(await pdf.save());
}

test.describe("Phase 7: East Asian personal name-seal, cross-page seal & Japan 決裁欄", () => {
  test("generates Japanese 認印 seal, applies 3-page 骑缝章/割印, places 決裁欄, and flattens locally", async ({
    page,
  }) => {
    const pdfBuf = await make3PagePdf();
    await page.goto("/editor?lang=ja", { waitUntil: "domcontentloaded" });
    await page.locator('[data-testid="pdf-file-input"]').setInputFiles({
      name: "ringisho.pdf",
      mimeType: "application/pdf",
      buffer: pdfBuf,
    });
    await expect(page.locator('[data-testid="pdf-page-sheet"]')).toBeVisible({
      timeout: 15000,
    });

    const isMobile = (page.viewportSize()?.width ?? 1440) < 768;
    const panelScope = isMobile ? '[data-testid="mobile-tools-sheet"]' : "aside";

    if (isMobile) {
      await page.locator('[data-testid="mobile-open-sheet-btn"]').click();
    }

    // 1. Open seal modal & generate personal 認印 name seal
    await page.locator(`${panelScope} [data-testid="open-seal-modal-btn"]`).click();
    await expect(page.locator('[data-testid="generated-seal-preview"]')).toBeVisible();
    await page.locator('[data-testid="seal-name-input"]').fill("髙橋");
    await page.locator('[data-testid="sig-confirm-btn"]').click();

    // 2. Apply cross-page seal across all 3 pages & verify right-edge alignment preview
    if (isMobile) {
      await page.locator('[data-testid="mobile-open-sheet-btn"]').click();
    }
    await page.locator(`${panelScope} [data-testid="apply-cross-page-seal-btn"]`).click();
    await expect(
      page.locator(`${panelScope} [data-testid="cross-seal-edge-preview"]`)
    ).toBeVisible();

    // 3. Place Japan 決裁欄 approval box group (3 boxes)
    await page.locator(`${panelScope} [data-testid="place-kessai-group-btn"]`).click();
    if (isMobile) {
      await page.locator('[data-testid="mobile-tools-sheet"] button[aria-label]').first().click();
    }

    // Page 1 should now contain 1 cross-page seal slice + 3 決裁欄 boxes = 4 seal fields
    await expect(page.locator('[data-testid="placed-field-seal"]')).toHaveCount(4);

    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      const w = isMobile ? 390 : 1440;
      await page.setViewportSize({ width: w, height: isMobile ? 844 : 900 });
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `playdf-p7-ja-seals-${w}.png`
        ),
      });
    }

    // 4. Download flattened PDF
    const dlPromise = page.waitForEvent("download");
    if (isMobile) {
      await page.locator('[data-testid="mobile-bar-download-btn"]').click();
    } else {
      await page.locator('[data-testid="download-signed-pdf-btn"]').click();
    }
    const dl = await dlPromise;
    expect(dl.suggestedFilename()).toContain("-signed.pdf");
  });
});
