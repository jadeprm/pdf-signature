import { test, expect } from "@playwright/test";
import { PDFDocument, StandardFonts, degrees } from "pdf-lib";

async function make3PageRotatedPdf(): Promise<Buffer> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);

  const p1 = pdf.addPage([595, 842]);
  p1.drawText("Page 1 — Signature: ________________", { x: 80, y: 200, size: 14, font });

  const p2 = pdf.addPage([595, 842]);
  p2.drawText("Page 2", { x: 80, y: 700, size: 14, font });

  const p3 = pdf.addPage([595, 842]);
  p3.setRotation(degrees(90));
  p3.drawText("Page 3 (/Rotate 90) Signature: ________________", {
    x: 100,
    y: 300,
    size: 14,
    font,
  });

  return Buffer.from(await pdf.save());
}

test.describe("P2-5: Mobile QA (iPhone 13 & Pixel 7) + Rotation & Zero-Network Regression", () => {
  test("zero horizontal overflow across key pages and >= 44px primary tap targets on mobile", async ({
    page,
  }, testInfo) => {
    const isMobileProject = testInfo.project.name !== "desktop";

    for (const route of ["/en", "/th", "/en/sign-pdf", "/en/login", "/editor"]) {
      await page.goto(route, { waitUntil: "domcontentloaded" });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
      expect(overflow, `Horizontal overflow on ${route}`).toBeLessThanOrEqual(2);
    }

    if (isMobileProject) {
      await page.goto("/en", { waitUntil: "domcontentloaded" });
      for (const id of [
        "header-sign-cta",
        "locale-switcher",
        "hero-self-sign-cta",
        "cookie-necessary-btn",
        "cookie-accept-all-btn",
      ]) {
        const box = await page.getByTestId(id).boundingBox();
        expect(box, `Missing ${id}`).not.toBeNull();
        if (box) {
          expect(box.height, `${id} tap height < 44px`).toBeGreaterThanOrEqual(44);
        }
      }
    }
  });

  test("touch signature drawing, pinch-zoom, no cookie banner over Download, and zero-network self-sign on 3-page /Rotate 90 PDF", async ({
    page,
  }, testInfo) => {
    const isMobileProject = testInfo.project.name !== "desktop";
    const pdfBuf = await make3PageRotatedPdf();

    const outboundApiPosts: string[] = [];
    page.on("request", (req) => {
      if (req.method() !== "GET" && req.method() !== "HEAD") {
        outboundApiPosts.push(`${req.method()} ${req.url()}`);
      }
    });

    await page.goto("/en/sign-pdf", { waitUntil: "networkidle" });
    await page.getByTestId("pdf-file-input").setInputFiles({
      name: "rotated-3page.pdf",
      mimeType: "application/pdf",
      buffer: pdfBuf,
    });

    await page.waitForURL(/\/editor/, { timeout: 20000 });
    await expect(page.getByTestId("pdf-page-canvas")).toBeVisible({
      timeout: 20000,
    });

    // Cookie banner must NOT exist on /editor (never hides download button)
    await expect(page.getByTestId("pdpa-cookie-banner")).toHaveCount(0);

    // Navigate to page 3 (/Rotate 90)
    await page.locator('[data-thumb-page="3"]').click();
    await page.waitForTimeout(300);

    // Open signing options sheet on mobile, or click create signature directly on desktop
    if (isMobileProject) {
      await page.getByTestId("mobile-open-sheet-btn").click();
      await page
        .getByTestId("mobile-tools-sheet")
        .getByTestId("open-signature-modal-btn")
        .click();
    } else {
      await page.getByTestId("open-signature-modal-btn").first().click();
    }
    const sigCanvas = page.getByTestId("sig-draw-canvas");
    await expect(sigCanvas).toBeVisible({ timeout: 10000 });
    // Wait briefly for lazy-loaded signature_pad to bind
    await page.waitForTimeout(350);

    const box = await sigCanvas.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      if (isMobileProject) {
        await sigCanvas.dispatchEvent("pointerdown", {
          pointerId: 1,
          pointerType: "touch",
          isPrimary: true,
          clientX: box.x + 40,
          clientY: box.y + 70,
          buttons: 1,
        });
        await sigCanvas.dispatchEvent("pointermove", {
          pointerId: 1,
          pointerType: "touch",
          isPrimary: true,
          clientX: box.x + 150,
          clientY: box.y + 50,
          buttons: 1,
        });
        await sigCanvas.dispatchEvent("pointermove", {
          pointerId: 1,
          pointerType: "touch",
          isPrimary: true,
          clientX: box.x + 210,
          clientY: box.y + 95,
          buttons: 1,
        });
        await sigCanvas.dispatchEvent("pointerup", {
          pointerId: 1,
          pointerType: "touch",
          isPrimary: true,
          clientX: box.x + 210,
          clientY: box.y + 95,
          buttons: 0,
        });
      } else {
        await page.mouse.move(box.x + 40, box.y + 60);
        await page.mouse.down();
        await page.mouse.move(box.x + 140, box.y + 90, { steps: 6 });
        await page.mouse.move(box.x + 210, box.y + 50, { steps: 6 });
        await page.mouse.up();
      }
    }
    await page.getByTestId("sig-confirm-btn").click();
    await expect(sigCanvas).toHaveCount(0);

    // Close mobile sheet if still open so page sheet is tappable
    if (isMobileProject) {
      const sheetOverlay = page.getByTestId("mobile-tools-sheet");
      if (await sheetOverlay.isVisible()) {
        await page.keyboard.press("Escape");
      }
    }

    // Place signature on page 3 (/Rotate 90)
    const sheet = page.getByTestId("pdf-page-sheet");
    const sheetBox = await sheet.boundingBox();
    expect(sheetBox).not.toBeNull();
    if (sheetBox) {
      await page.mouse.click(
        sheetBox.x + sheetBox.width * 0.5,
        sheetBox.y + sheetBox.height * 0.5
      );
    }
    await expect(page.getByTestId("placed-field-signature")).toBeVisible();

    // Test two-finger pinch-zoom pointer gesture on page canvas container
    const zoomTextBefore = await page.getByTestId("zoom-pct").innerText();
    await page.evaluate(() => {
      const sheetEl = document.querySelector('[data-testid="pdf-page-sheet"]');
      const stage = sheetEl?.parentElement;
      if (!stage) return;
      const fire = (type: string, id: number, x: number, y: number) => {
        stage.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            pointerId: id,
            pointerType: "touch",
            clientX: x,
            clientY: y,
          })
        );
      };
      fire("pointerdown", 1, 120, 300);
      fire("pointerdown", 2, 220, 300);
      fire("pointermove", 1, 60, 300);
      fire("pointermove", 2, 280, 300);
      fire("pointerup", 1, 60, 300);
      fire("pointerup", 2, 280, 300);
    });
    const zoomTextAfter = await page.getByTestId("zoom-pct").innerText();
    expect(zoomTextAfter).not.toBe(zoomTextBefore);

    // Download flattened PDF (must succeed and make zero outbound POST/PUT requests)
    const downloadBtn = isMobileProject
      ? page.getByTestId("mobile-bar-download-btn")
      : page.getByTestId("download-signed-pdf-btn");
    await expect(downloadBtn).toBeVisible();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      downloadBtn.click(),
    ]);
    expect(download.suggestedFilename()).toContain("-signed.pdf");
    expect(outboundApiPosts).toEqual([]);
  });
});
