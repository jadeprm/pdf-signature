import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { createCanvas } from "@napi-rs/canvas";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

function makeTestImage(w: number, h: number, format: "png" | "jpeg"): Buffer {
  const c = createCanvas(w, h);
  const ctx = c.getContext("2d");
  ctx.fillStyle = format === "png" ? "#1e40af" : "#b91c1c";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(10, 10, Math.max(10, w - 20), Math.max(10, h - 20));
  return format === "png" ? c.toBuffer("image/png") : c.toBuffer("image/jpeg", 85);
}

async function makePdf(pageSizes: Array<[number, number]>): Promise<Buffer> {
  const doc = await PDFDocument.create();
  for (const [w, h] of pageSizes) {
    const page = doc.addPage([w, h]);
    page.drawRectangle({ x: 20, y: 20, width: 60, height: 30, color: rgb(0.1, 0.25, 0.55) });
  }
  return Buffer.from(await doc.save());
}

function attachPrivacyGuard(page: Page) {
  const leaks: string[] = [];
  page.on("request", (req) => {
    const url = req.url();
    if (/googlesyndication|adsbygoogle|doubleclick|fundingchoicesmessages/i.test(url)) {
      leaks.push(`AD_HOST ${url}`);
    }
    if (/cdn\.jsdelivr\.net|unpkg\.com|tessdata\.projectnaptha\.com/i.test(url)) {
      leaks.push(`EXTERNAL_CDN ${url}`);
    }
    const body = req.postDataBuffer();
    if (body && body.includes(Buffer.from("%PDF"))) {
      leaks.push(`PDF_UPLOAD ${req.method()} ${url}`);
    }
  });
  return leaks;
}

async function readDownloadPdf(page: Page, trigger: () => Promise<void>): Promise<{
  filename: string;
  doc: PDFDocument;
  bytes: Buffer;
}> {
  const dlPromise = page.waitForEvent("download");
  await trigger();
  const dl = await dlPromise;
  const p = await dl.path();
  expect(p).toBeTruthy();
  const bytes = fs.readFileSync(p!);
  const doc = await PDFDocument.load(bytes);
  return { filename: dl.suggestedFilename(), doc, bytes };
}

test.describe("Phase 2 — On-device PDF tools (compress, merge, split, rotate, organize)", () => {
  test("all 14 on-device PDF tools work end-to-end with zero PDF upload, zero CDN, and zero ad hosts", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const leaks = attachPrivacyGuard(page);

    // 1. Compress
    const compressInput = await makePdf([[595, 842], [595, 842]]);
    await page.goto("/editor/compress?lang=en", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles({
      name: "report.pdf",
      mimeType: "application/pdf",
      buffer: compressInput,
    });
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 20_000 });
    const compOut = await readDownloadPdf(page, () => page.getByTestId("tool-download").click());
    expect(compOut.filename).toBe("report-compressed.pdf");
    expect(compOut.doc.getPageCount()).toBe(2);

    // 2. Merge (distinct page widths prove order: 400 -> 500 -> 600)
    const pdfA = await makePdf([[400, 600]]);
    const pdfB = await makePdf([[500, 700], [600, 800]]);
    await page.goto("/editor/merge?lang=en", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles([
      { name: "a.pdf", mimeType: "application/pdf", buffer: pdfA },
      { name: "b.pdf", mimeType: "application/pdf", buffer: pdfB },
    ]);
    await expect(page.getByTestId("merge-list").locator("li")).toHaveCount(2);
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 20_000 });
    const mergeOut = await readDownloadPdf(page, () => page.getByTestId("tool-download").click());
    expect(mergeOut.doc.getPageCount()).toBe(3);
    expect(mergeOut.doc.getPages().map((p) => Math.round(p.getWidth()))).toEqual([400, 500, 600]);

    // 3. Split (4 pages -> range "1-2, 4" -> 2 outputs: 2 pages & 1 page)
    const pdf4 = await makePdf([[300, 500], [400, 500], [500, 500], [600, 500]]);
    await page.goto("/editor/split?lang=en", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles({
      name: "four.pdf",
      mimeType: "application/pdf",
      buffer: pdf4,
    });
    const rangesInput = page.getByTestId("split-ranges");
    await expect(rangesInput).toBeVisible({ timeout: 15_000 });
    await rangesInput.fill("1-2, 4");
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 20_000 });
    const downloads = page.getByTestId("tool-download");
    await expect(downloads).toHaveCount(2);
    const split1 = await readDownloadPdf(page, () => downloads.nth(0).click());
    const split2 = await readDownloadPdf(page, () => downloads.nth(1).click());
    expect(split1.doc.getPageCount()).toBe(2);
    expect(split2.doc.getPageCount()).toBe(1);
    expect(Math.round(split2.doc.getPage(0).getWidth())).toBe(600);

    // 4. Rotate (+90 on all pages)
    const pdf2 = await makePdf([[595, 842], [595, 842]]);
    await page.goto("/editor/rotate?lang=en", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles({
      name: "scan.pdf",
      mimeType: "application/pdf",
      buffer: pdf2,
    });
    await page.getByTestId("rotate-all-right").click();
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 20_000 });
    const rotOut = await readDownloadPdf(page, () => page.getByTestId("tool-download").click());
    expect(rotOut.doc.getPageCount()).toBe(2);
    expect(rotOut.doc.getPage(0).getRotation().angle).toBe(90);
    expect(rotOut.doc.getPage(1).getRotation().angle).toBe(90);

    // 5. Organize (3 pages -> delete page 2 -> 2 pages keeping widths 300 & 500)
    const pdf3 = await makePdf([[300, 500], [400, 500], [500, 500]]);
    await page.goto("/editor/organize?lang=en", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles({
      name: "pack.pdf",
      mimeType: "application/pdf",
      buffer: pdf3,
    });
    await expect(page.getByTestId("organize-grid").locator("li")).toHaveCount(3, { timeout: 15_000 });
    await page.getByTestId("organize-delete").nth(1).click();
    await expect(page.getByTestId("organize-grid").locator("li")).toHaveCount(2);
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 20_000 });
    const orgOut = await readDownloadPdf(page, () => page.getByTestId("tool-download").click());
    expect(orgOut.doc.getPageCount()).toBe(2);
    expect(orgOut.doc.getPages().map((p) => Math.round(p.getWidth()))).toEqual([300, 500]);

    // 6. PDF to images (2 pages -> 72 DPI JPG -> downloadable ZIP with PK magic)
    await page.goto("/editor/pdf-to-images?lang=en", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles({
      name: "slides.pdf",
      mimeType: "application/pdf",
      buffer: pdf2,
    });
    await page.getByTestId("img-dpi-72").click();
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 20_000 });
    const zipDlPromise = page.waitForEvent("download");
    await page.getByTestId("tool-download-zip").click();
    const zipDl = await zipDlPromise;
    expect(zipDl.suggestedFilename()).toBe("slides-jpeg-72dpi.zip");
    const zipPath = await zipDl.path();
    const zipBytes = fs.readFileSync(zipPath!);
    expect(zipBytes[0]).toBe(0x50); // 'P'
    expect(zipBytes[1]).toBe(0x4b); // 'K'
    expect(zipBytes[2]).toBe(0x03);
    expect(zipBytes[3]).toBe(0x04);

    // 7. Images to PDF (PNG portrait + JPEG landscape -> 2-page A4 PDF)
    const pngBuf = makeTestImage(160, 240, "png");
    const jpgBuf = makeTestImage(240, 160, "jpeg");
    await page.goto("/editor/images-to-pdf?lang=en", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles([
      { name: "photo1.png", mimeType: "image/png", buffer: pngBuf },
      { name: "photo2.jpg", mimeType: "image/jpeg", buffer: jpgBuf },
    ]);
    await expect(page.getByTestId("images-list").locator("li")).toHaveCount(2);
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 20_000 });
    const imgPdfOut = await readDownloadPdf(page, () => page.getByTestId("tool-download").click());
    expect(imgPdfOut.filename).toBe("photo1.pdf");
    expect(imgPdfOut.doc.getPageCount()).toBe(2);
    expect(Math.round(imgPdfOut.doc.getPage(0).getWidth())).toBe(595);
    expect(Math.round(imgPdfOut.doc.getPage(1).getWidth())).toBe(842);

    // 8. Watermark (Thai text across pages -> 2-page watermarked PDF, zero upload)
    await page.goto("/editor/watermark?lang=th", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles({
      name: "contract.pdf",
      mimeType: "application/pdf",
      buffer: pdf2,
    });
    const wmText = page.getByTestId("watermark-text");
    await expect(wmText).toBeVisible({ timeout: 15_000 });
    await wmText.fill("สำเนาถูกต้อง");
    await page.getByTestId("watermark-pos-tile").click();
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 20_000 });
    const wmOut = await readDownloadPdf(page, () => page.getByTestId("tool-download").click());
    expect(wmOut.filename).toBe("contract-watermarked.pdf");
    expect(wmOut.doc.getPageCount()).toBe(2);
    expect(wmOut.bytes.byteLength).toBeGreaterThan(pdf2.byteLength);

    // 9. Page numbers (Thai numerals ๑ / ๒ on 2-page PDF, zero upload)
    await page.goto("/editor/page-numbers?lang=th", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles({
      name: "report.pdf",
      mimeType: "application/pdf",
      buffer: pdf2,
    });
    await expect(page.getByTestId("pn-preview")).toBeVisible({ timeout: 15_000 });
    await page.getByTestId("pn-num-thai").click();
    await expect(page.getByTestId("pn-preview")).toHaveText("๑ / ๒");
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 20_000 });
    const pnOut = await readDownloadPdf(page, () => page.getByTestId("tool-download").click());
    expect(pnOut.filename).toBe("report-numbered.pdf");
    expect(pnOut.doc.getPageCount()).toBe(2);
    expect(pnOut.bytes.byteLength).toBeGreaterThan(pdf2.byteLength);

    // 10. Protect (AES-256) + 11. Unlock (wrong password rejected, right password decrypts)
    await page.goto("/editor/protect?lang=en", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles({
      name: "secret.pdf",
      mimeType: "application/pdf",
      buffer: pdf2,
    });
    await page.getByTestId("protect-password").fill("airmail-256");
    await page.getByTestId("protect-confirm").fill("airmail-256");
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 25_000 });
    const protDlPromise = page.waitForEvent("download");
    await page.getByTestId("tool-download").click();
    const protDl = await protDlPromise;
    expect(protDl.suggestedFilename()).toBe("secret-protected.pdf");
    const protBytes = fs.readFileSync((await protDl.path())!);
    await expect(PDFDocument.load(protBytes)).rejects.toThrow(/encrypt/i);

    await page.goto("/editor/unlock?lang=en", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles({
      name: "secret-protected.pdf",
      mimeType: "application/pdf",
      buffer: protBytes,
    });
    await page.getByTestId("unlock-password").fill("wrong-pw");
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-error")).toBeVisible({ timeout: 20_000 });
    await page.getByTestId("unlock-password").fill("airmail-256");
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 20_000 });
    const unlockOut = await readDownloadPdf(page, () => page.getByTestId("tool-download").click());
    expect(unlockOut.filename).toBe("secret-protected-unlocked.pdf");
    expect(unlockOut.doc.getPageCount()).toBe(2);

    // Build a 1-page text PDF for Word/Excel/OCR tests
    const textDoc = await PDFDocument.create();
    const helv = await textDoc.embedFont(StandardFonts.HelveticaBold);
    const tp = textDoc.addPage([595, 300]);
    tp.drawText("PLAYDF REPORT", { x: 40, y: 220, size: 28, font: helv, color: rgb(0, 0, 0) });
    tp.drawText("Item", { x: 40, y: 150, size: 14, font: helv, color: rgb(0, 0, 0) });
    tp.drawText("42", { x: 240, y: 150, size: 14, font: helv, color: rgb(0, 0, 0) });
    const textPdfBytes = Buffer.from(await textDoc.save());

    // 12. PDF to Word (.docx zero-dep OOXML)
    await page.goto("/editor/pdf-to-word?lang=en", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles({
      name: "memo.pdf",
      mimeType: "application/pdf",
      buffer: textPdfBytes,
    });
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 20_000 });
    const docxDlPromise = page.waitForEvent("download");
    await page.getByTestId("tool-download").click();
    const docxDl = await docxDlPromise;
    expect(docxDl.suggestedFilename()).toBe("memo.docx");
    const docxBytes = fs.readFileSync((await docxDl.path())!);
    expect(docxBytes.subarray(0, 4).toString("hex")).toBe("504b0304");
    expect(docxBytes.toString("utf8")).toContain("PLAYDF REPORT");

    // 13. PDF to Excel (.xlsx zero-dep OOXML)
    await page.goto("/editor/pdf-to-excel?lang=en", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles({
      name: "table.pdf",
      mimeType: "application/pdf",
      buffer: textPdfBytes,
    });
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 20_000 });
    const xlsxDlPromise = page.waitForEvent("download");
    await page.getByTestId("tool-download").click();
    const xlsxDl = await xlsxDlPromise;
    expect(xlsxDl.suggestedFilename()).toBe("table.xlsx");
    const xlsxBytes = fs.readFileSync((await xlsxDl.path())!);
    expect(xlsxBytes.subarray(0, 4).toString("hex")).toBe("504b0304");
    expect(xlsxBytes.toString("utf8")).toContain("<v>42</v>");

    // 14. OCR PDF (self-hosted tesseract.js, zero external CDN requests)
    await page.goto("/editor/ocr?lang=en", { waitUntil: "domcontentloaded" });
    await page.getByTestId("tool-file-input").setInputFiles({
      name: "scan.pdf",
      mimeType: "application/pdf",
      buffer: textPdfBytes,
    });
    await page.getByTestId("ocr-lang-eng").click();
    await page.getByTestId("tool-run").click();
    await expect(page.getByTestId("tool-result")).toBeVisible({ timeout: 45_000 });
    const ocrOut = await readDownloadPdf(page, () => page.getByTestId("tool-download").first().click());
    expect(ocrOut.filename).toBe("scan-ocr.pdf");
    expect(ocrOut.doc.getPageCount()).toBe(1);

    expect(leaks).toEqual([]);
  });

  test("hub and workspaces render cleanly in en, th, and ur (RTL) with zero overflow", async ({
    page,
  }) => {
    for (const [loc, dir] of [
      ["en", "ltr"],
      ["th", "ltr"],
      ["ur", "rtl"],
    ] as const) {
      await page.goto(`/${loc}/pdf-tools`, { waitUntil: "domcontentloaded" });
      await expect(page.getByTestId("tools-grid")).toBeVisible();
      await expect(page.locator(`[lang="${loc}"]`).first()).toHaveAttribute("dir", dir);
      const overflowHub = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
      );
      expect(overflowHub, `overflow on /${loc}/pdf-tools`).toBe(false);

      await page.goto(`/editor/compress?lang=${loc}`, { waitUntil: "domcontentloaded" });
      await expect(page.getByTestId("tool-title")).toBeVisible();
      await expect(page.locator(`main[lang="${loc}"]`)).toHaveAttribute("dir", dir);
      const overflowTool = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 2
      );
      expect(overflowTool, `overflow on /editor/compress?lang=${loc}`).toBe(false);
    }
  });
});
