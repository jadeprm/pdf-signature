import { test, expect, type Page } from "@playwright/test";
import fs from "node:fs";
import { PDFDocument, rgb } from "pdf-lib";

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
  test("compress, merge, split, rotate, organize work end-to-end with zero PDF upload and zero ad hosts", async ({
    page,
  }) => {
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
