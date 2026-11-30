import { test, expect } from "@playwright/test";
import { PDFDocument, StandardFonts } from "pdf-lib";
import fs from "node:fs";
import path from "node:path";

async function createSamplePdfBuffer(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);

  const p1 = doc.addPage([595, 842]);
  p1.drawText("Agreement Document - Page 1", { x: 60, y: 760, size: 18, font });
  p1.drawText("Please review and sign below.", { x: 60, y: 720, size: 12, font });
  p1.drawText("Signature: _______________________", { x: 60, y: 220, size: 12, font });
  p1.drawText("(............................)", { x: 120, y: 185, size: 12, font });

  const p2 = doc.addPage([595, 842]);
  p2.drawText("Appendix - Page 2", { x: 60, y: 760, size: 18, font });
  p2.drawText("Sign here: _______________________", { x: 60, y: 260, size: 12, font });

  return Buffer.from(await doc.save());
}

test.describe("Self-sign PDF (client-side only)", () => {
  test("signs a PDF with zero network transmission of PDF or signature", async ({
    page,
  }, testInfo) => {
    const pdfBuffer = await createSamplePdfBuffer();
    const isPhone = testInfo.project.name !== "desktop";

    const leakedRequests: string[] = [];
    page.on("request", (req) => {
      const method = req.method();
      const postData = req.postDataBuffer();
      const url = req.url();
      // Ignore Next.js dev HMR/RSC GETs; fail if any non-GET or PDF/PNG payload is ever sent
      if (method !== "GET" && method !== "HEAD") {
        leakedRequests.push(`${method} ${url}`);
      }
      if (postData && postData.length > 0) {
        leakedRequests.push(`BODY(${postData.length}B) ${url}`);
      }
      if (url.includes("googlesyndication") || url.includes("adsbygoogle")) {
        leakedRequests.push(`AD_SCRIPT ${url}`);
      }
    });

    await page.goto("/th/sign-pdf", { waitUntil: "networkidle" });
    await expect(
      page.getByText(/ไม่ถูกอัปโหลด|ไม่ออกจากเครื่อง/).first()
    ).toBeVisible();

    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      fs.mkdirSync(process.env.CAPTURE_WALKTHROUGH_DIR, { recursive: true });
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `phase1-landing-${testInfo.project.name}.png`
        ),
        fullPage: false,
      });
    }

    // Upload sample PDF on landing page -> triggers IndexedDB save + full navigation to /editor
    const fileInput = page.getByTestId("pdf-file-input");
    await fileInput.setInputFiles({
      name: "sample-agreement.pdf",
      mimeType: "application/pdf",
      buffer: pdfBuffer,
    });

    await page.waitForURL("**/editor?lang=th", { timeout: 15000 });
    await expect(page.getByTestId("pdf-page-canvas")).toBeVisible({
      timeout: 15000,
    });

    // Wait for ghost box suggestion from pdf.js text scan
    const ghost = page.getByTestId("ghost-box").first();
    await expect(ghost).toBeVisible({ timeout: 15000 });

    // Click ghost box -> prompts signature creation modal (since no signature saved yet)
    await ghost.click();

    const sigCanvas = page.getByTestId("sig-draw-canvas");
    await expect(sigCanvas).toBeVisible();
    const box = await sigCanvas.boundingBox();
    expect(box).not.toBeNull();

    if (box) {
      if (isPhone) {
        // Simulate pointer/touch stroke on phone
        await sigCanvas.dispatchEvent("pointerdown", {
          pointerId: 1,
          pointerType: "touch",
          isPrimary: true,
          clientX: box.x + 40,
          clientY: box.y + 80,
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
          clientX: box.x + 220,
          clientY: box.y + 110,
          buttons: 1,
        });
        await sigCanvas.dispatchEvent("pointerup", {
          pointerId: 1,
          pointerType: "touch",
          isPrimary: true,
          clientX: box.x + 220,
          clientY: box.y + 110,
          buttons: 0,
        });
      } else {
        await page.mouse.move(box.x + 40, box.y + 90);
        await page.mouse.down();
        await page.mouse.move(box.x + 140, box.y + 55, { steps: 6 });
        await page.mouse.move(box.x + 240, box.y + 105, { steps: 6 });
        await page.mouse.up();
      }
    }

    await page.getByTestId("sig-confirm-btn").click();
    await expect(page.getByTestId("placed-field-signature")).toBeVisible();

    // Add a Thai date field too
    if (isPhone) {
      await page.getByTestId("mobile-open-sheet-btn").click();
      await page.getByTestId("mobile-tools-sheet").getByTestId("tool-date").click();
    } else {
      await page.getByTestId("tool-date").first().click();
    }

    const sheet = page.getByTestId("pdf-page-sheet");
    const sheetBox = await sheet.boundingBox();
    expect(sheetBox).not.toBeNull();
    if (sheetBox) {
      await page.mouse.click(
        sheetBox.x + sheetBox.width * 0.5,
        sheetBox.y + sheetBox.height * 0.45
      );
    }
    await expect(page.getByTestId("placed-field-date")).toBeVisible();

    // Trigger download and verify valid flattened PDF output
    const downloadPromise = page.waitForEvent("download");
    if (isPhone) {
      await page.getByTestId("mobile-bar-download-btn").click();
    } else {
      await page.getByTestId("download-signed-pdf-btn").click();
    }
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe("sample-agreement-signed.pdf");

    const downloadedPath = await download.path();
    expect(downloadedPath).not.toBeNull();
    if (downloadedPath) {
      const outBytes = fs.readFileSync(downloadedPath);
      expect(outBytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
      const outDoc = await PDFDocument.load(outBytes);
      expect(outDoc.getPageCount()).toBe(2);
    }

    // Verify ZERO network requests leaked PDF or signature bytes
    expect(leakedRequests).toEqual([]);

    // Ensure artifact screenshot dir exists if requested via env
    if (process.env.CAPTURE_WALKTHROUGH_DIR) {
      fs.mkdirSync(process.env.CAPTURE_WALKTHROUGH_DIR, { recursive: true });
      await page.screenshot({
        path: path.join(
          process.env.CAPTURE_WALKTHROUGH_DIR,
          `phase1-editor-${testInfo.project.name}.png`
        ),
        fullPage: false,
      });
    }
  });
});
