import { describe, it, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { createCanvas } from "@napi-rs/canvas";
import {
  looksLikePdf,
  looksLikePng,
  readPngDimensions,
  validatePdfBytes,
} from "@/lib/pdf/validate";

describe("PDF & PNG validation", () => {
  it("rejects non-PDF files even with .pdf extension", async () => {
    const fake = new TextEncoder().encode("<html>not a pdf</html>");
    expect(looksLikePdf(fake)).toBe(false);
    const res = await validatePdfBytes(fake);
    expect(res).toEqual({ ok: false, error: "NOT_PDF" });
  });

  it("accepts valid PDF and returns accurate page count", async () => {
    const doc = await PDFDocument.create();
    doc.addPage([595, 842]);
    doc.addPage([595, 842]);
    const bytes = await doc.save();

    expect(looksLikePdf(bytes)).toBe(true);
    const res = await validatePdfBytes(bytes);
    expect(res.ok).toBe(true);
    if (res.ok) expect(res.pageCount).toBe(2);
  });

  it("rejects PDFs exceeding size or page limits", async () => {
    const doc = await PDFDocument.create();
    doc.addPage([595, 842]);
    doc.addPage([595, 842]);
    doc.addPage([595, 842]);
    const bytes = await doc.save();

    const tooMany = await validatePdfBytes(bytes, { maxPages: 2 });
    expect(tooMany).toEqual({ ok: false, error: "TOO_MANY_PAGES" });

    const tooLarge = await validatePdfBytes(bytes, { maxBytes: 100 });
    expect(tooLarge).toEqual({ ok: false, error: "FILE_TOO_LARGE" });
  });

  it("reads PNG magic bytes and header dimensions accurately", () => {
    const c = createCanvas(320, 140);
    const png = new Uint8Array(c.toBuffer("image/png"));
    expect(looksLikePng(png)).toBe(true);
    expect(readPngDimensions(png)).toEqual({ width: 320, height: 140 });
    expect(looksLikePng(new Uint8Array([1, 2, 3, 4]))).toBe(false);
  });
});
