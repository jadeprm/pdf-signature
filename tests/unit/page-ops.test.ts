import { describe, expect, it } from "vitest";
import { PDFDocument, degrees } from "pdf-lib";
import {
  everyN,
  extractPages,
  mergePdfs,
  organizePdf,
  parseRanges,
  rotatePages,
  splitPdf,
} from "@/lib/pdf-tools/page-ops";

/** Pages carry their own width so order is checkable: page k has width 100+k. */
async function pdfWith(n: number, rotate = 0): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let k = 0; k < n; k++) {
    const p = doc.addPage([100 + k, 200]);
    if (rotate) p.setRotation(degrees(rotate));
  }
  return doc.save();
}

async function widths(bytes: Uint8Array) {
  const d = await PDFDocument.load(bytes);
  return d.getPages().map((p) => p.getWidth());
}

describe("page tools", () => {
  it("merges in the given order", async () => {
    const out = await mergePdfs([await pdfWith(2), await pdfWith(3)]);
    expect(await widths(out)).toEqual([100, 101, 100, 101, 102]);
  });

  it("parses ranges incl. open end and CJK/Arabic separators", () => {
    expect(parseRanges("1-3, 5, 8-", 9)).toEqual([[0, 1, 2], [4], [7, 8]]);
    expect(parseRanges("1、2，3", 3)).toEqual([[0], [1], [2]]);
    expect(parseRanges("2~3", 3)).toEqual([[1, 2]]);
    expect(() => parseRanges("0-2", 3)).toThrow("RANGE_INVALID");
    expect(() => parseRanges("2-9", 3)).toThrow("RANGE_INVALID");
    expect(() => parseRanges("abc", 3)).toThrow("RANGE_INVALID");
    expect(() => parseRanges("", 3)).toThrow("RANGE_INVALID");
  });

  it("splits every N pages", async () => {
    expect(everyN(5, 2)).toEqual([[0, 1], [2, 3], [4]]);
    const parts = await splitPdf(await pdfWith(5), everyN(5, 2));
    expect(parts).toHaveLength(3);
    expect(await widths(parts[2])).toEqual([104]);
  });

  it("extracts selected pages", async () => {
    expect(await widths(await extractPages(await pdfWith(4), [3, 0]))).toEqual([103, 100]);
    await expect(extractPages(await pdfWith(2), [5])).rejects.toThrow("RANGE_INVALID");
  });

  it("rotation adds to existing /Rotate and wraps", async () => {
    const out = await rotatePages(await pdfWith(3, 270), 180, [1]);
    const d = await PDFDocument.load(out);
    expect(d.getPages().map((p) => p.getRotation().angle)).toEqual([270, 90, 270]);
    const all = await PDFDocument.load(await rotatePages(await pdfWith(2), -90));
    expect(all.getPages().map((p) => p.getRotation().angle)).toEqual([270, 270]);
  });

  it("organizes: reorder, delete, duplicate, blank, rotate", async () => {
    const out = await organizePdf(await pdfWith(3), [
      { kind: "page", index: 2 },
      { kind: "blank" },
      { kind: "page", index: 0, rotate: 90 },
      { kind: "page", index: 0 },
    ]);
    const d = await PDFDocument.load(out);
    expect(d.getPages().map((p) => p.getWidth())).toEqual([102, 100, 100, 100]);
    expect(d.getPage(2).getRotation().angle).toBe(90);
    expect(d.getPage(3).getRotation().angle).toBe(0);
  });
});
