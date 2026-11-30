import { describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import { PDFDocument, PDFName } from "pdf-lib";
import { applyImageWatermark, applyTextWatermark } from "@/lib/pdf-tools/watermark";
import {
  applyPageNumbers,
  applyPageNumberStamps,
  formatPageNumberLabel,
} from "@/lib/pdf-tools/page-numbers";

async function makeBlankPdf(pages: number): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  for (let i = 0; i < pages; i++) {
    doc.addPage([595, 842]);
  }
  return doc.save();
}

function makePng(w: number, h: number, text?: string): Uint8Array {
  const c = createCanvas(w, h);
  const ctx = c.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#14213d";
  if (text) {
    ctx.font = "24px sans-serif";
    ctx.fillText(text, 10, Math.round(h / 2));
  } else {
    ctx.fillRect(4, 4, w - 8, h - 8);
  }
  return new Uint8Array(c.toBuffer("image/png"));
}

function pageXObjectCount(doc: PDFDocument, pageIdx: number): number {
  const page = doc.getPage(pageIdx);
  const res = page.node.Resources();
  const xobj = res?.get(PDFName.of("XObject"));
  if (!xobj) return 0;
  const resolved = doc.context.lookup(xobj);
  return resolved && "keys" in resolved && typeof resolved.keys === "function"
    ? (resolved.keys() as unknown[]).length
    : 0;
}

describe("watermark (on-device)", () => {
  it("stamps complex-script text watermarks via PNG embed on selected pages only", async () => {
    const input = await makeBlankPdf(3);
    const scripts = ["ลับมาก — สำเนา", "गोपनीय", "গোপনীয়", "خفیہ دستاویز", "機密", "대외비"];

    for (const label of scripts) {
      const out = await applyTextWatermark(
        input,
        label,
        async (text, opts) => makePng(opts.widthPt, opts.heightPt, text),
        { opacity: 0.3, angle: 45, position: "center", pages: [0, 2] }
      );
      const doc = await PDFDocument.load(out);
      expect(doc.getPageCount()).toBe(3);
      expect(pageXObjectCount(doc, 0)).toBeGreaterThan(0);
      expect(pageXObjectCount(doc, 1)).toBe(0);
      expect(pageXObjectCount(doc, 2)).toBeGreaterThan(0);
    }
  });

  it("supports image watermark and tile mode across all pages", async () => {
    const input = await makeBlankPdf(2);
    const stamp = makePng(120, 60);
    const out = await applyImageWatermark(
      input,
      { bytes: stamp, mime: "image/png" },
      { opacity: 0.2, angle: -30, position: "tile" }
    );
    const doc = await PDFDocument.load(out);
    expect(doc.getPageCount()).toBe(2);
    expect(pageXObjectCount(doc, 0)).toBeGreaterThan(0);
    expect(pageXObjectCount(doc, 1)).toBeGreaterThan(0);
  });

  it("rejects empty text and invalid page ranges", async () => {
    const input = await makeBlankPdf(2);
    await expect(
      applyTextWatermark(input, "   ", async () => makePng(100, 30))
    ).rejects.toThrow("NO_INPUT");
    await expect(
      applyImageWatermark(input, { bytes: makePng(50, 50) }, { pages: [9] })
    ).rejects.toThrow("RANGE_INVALID");
  });
});

describe("page numbers (on-device, 5 numeral systems)", () => {
  it("formats Latin, Thai, Devanagari, Bengali, and Urdu numerals accurately", () => {
    expect(
      formatPageNumberLabel(0, 12, { format: "{n} / {total}", startNumber: 1, numeralSystem: "latin" })
    ).toBe("1 / 12");
    expect(
      formatPageNumberLabel(0, 12, { format: "{n} / {total}", startNumber: 1, numeralSystem: "thai" })
    ).toBe("๑ / ๑๒");
    expect(
      formatPageNumberLabel(1, 10, { format: "{n} / {total}", startNumber: 3, numeralSystem: "deva" })
    ).toBe("४ / १०");
    expect(
      formatPageNumberLabel(0, 5, { format: "{n}", startNumber: 2, numeralSystem: "beng" })
    ).toBe("২");
    expect(
      formatPageNumberLabel(0, 9, { format: "{n} / {total}", startNumber: 1, numeralSystem: "arabext" })
    ).toBe("۱ / ۹");
  });

  it("embeds PNG page numbers for non-Latin scripts and refuses WinAnsi fallback for non-ASCII", async () => {
    const input = await makeBlankPdf(3);
    await expect(
      applyPageNumbers(input, { numeralSystem: "thai" })
    ).rejects.toThrow("NON_ASCII_REQUIRES_RENDERER");

    const renderedLabels: string[] = [];
    const out = await applyPageNumbers(
      input,
      {
        position: "bottom-right",
        format: "{n} / {total}",
        startNumber: 2,
        numeralSystem: "thai",
        pages: [1, 2],
      },
      async (text, opts) => {
        renderedLabels.push(text);
        return makePng(Math.round(opts.widthPt), Math.round(opts.heightPt), text);
      }
    );
    expect(renderedLabels).toEqual(["๒ / ๓", "๓ / ๓"]);
    const doc = await PDFDocument.load(out);
    expect(pageXObjectCount(doc, 0)).toBe(0);
    expect(pageXObjectCount(doc, 1)).toBeGreaterThan(0);
    expect(pageXObjectCount(doc, 2)).toBeGreaterThan(0);
  });

  it("applies pre-rendered stamps via worker helper", async () => {
    const input = await makeBlankPdf(2);
    const out = await applyPageNumberStamps(
      input,
      [
        { pageIndex: 0, pngBytes: makePng(90, 20, "1"), widthPt: 90, heightPt: 20 },
        { pageIndex: 1, pngBytes: makePng(90, 20, "2"), widthPt: 90, heightPt: 20 },
      ],
      { position: "top-left", marginPt: 20 }
    );
    const doc = await PDFDocument.load(out);
    expect(pageXObjectCount(doc, 0)).toBeGreaterThan(0);
    expect(pageXObjectCount(doc, 1)).toBeGreaterThan(0);
  });
});
