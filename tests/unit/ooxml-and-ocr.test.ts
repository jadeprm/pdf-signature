import path from "node:path";
import { describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import { PDFDocument } from "pdf-lib";
import { createWorker, OEM } from "tesseract.js";
import {
  buildDocx,
  buildXlsx,
  excelColLetter,
  extractParagraphsPerPage,
  extractTableRows,
  xmlEscape,
  type ExtractedPage,
} from "@/lib/pdf-tools/ooxml";

function readStoreZipEntries(zip: Uint8Array): Record<string, string> {
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
  const dec = new TextDecoder();
  const entries: Record<string, string> = {};
  let pos = 0;
  while (pos + 30 <= zip.length && view.getUint32(pos, true) === 0x04034b50) {
    const compSize = view.getUint32(pos + 18, true);
    const nameLen = view.getUint16(pos + 26, true);
    const extraLen = view.getUint16(pos + 28, true);
    const name = dec.decode(zip.subarray(pos + 30, pos + 30 + nameLen));
    const dataStart = pos + 30 + nameLen + extraLen;
    entries[name] = dec.decode(zip.subarray(dataStart, dataStart + compSize));
    pos = dataStart + compSize;
  }
  return entries;
}

describe("zero-dep OOXML (.docx and .xlsx)", () => {
  it("builds a valid .docx ZIP archive preserving paragraphs, XML escaping, and page breaks", () => {
    const pages: ExtractedPage[] = [
      {
        pageNumber: 1,
        runs: [
          { str: "Invoice", x: 50, y: 40, width: 45, height: 14 },
          { str: "#102 & Co", x: 102, y: 40, width: 60, height: 14 },
          { str: "สวัสดี <playdf>", x: 50, y: 90, width: 90, height: 12 },
        ],
      },
      {
        pageNumber: 2,
        runs: [{ str: "Page two notes", x: 50, y: 40, width: 80, height: 12 }],
      },
    ];

    expect(extractParagraphsPerPage(pages)).toEqual([
      ["Invoice #102 & Co", "สวัสดี <playdf>"],
      ["Page two notes"],
    ]);

    const docx = buildDocx(pages);
    expect(docx[0]).toBe(0x50); // P
    expect(docx[1]).toBe(0x4b); // K

    const files = readStoreZipEntries(docx);
    expect(files["[Content_Types].xml"]).toContain("wordprocessingml.document.main+xml");
    expect(files["_rels/.rels"]).toContain("word/document.xml");
    expect(files["word/document.xml"]).toContain("Invoice #102 &amp; Co");
    expect(files["word/document.xml"]).toContain("สวัสดี &lt;playdf&gt;");
    expect(files["word/document.xml"]).toContain('<w:br w:type="page"/>');
    expect(files["word/document.xml"]).toContain("Page two notes");
  });

  it("builds a valid .xlsx workbook splitting table columns and numeric values", () => {
    const pages: ExtractedPage[] = [
      {
        pageNumber: 1,
        runs: [
          { str: "Item", x: 40, y: 30, width: 30, height: 12 },
          { str: "Qty", x: 200, y: 30, width: 25, height: 12 },
          { str: "Total", x: 320, y: 30, width: 35, height: 12 },
          { str: "Paper", x: 40, y: 55, width: 35, height: 12 },
          { str: "4", x: 200, y: 55, width: 8, height: 12 },
          { str: "199.50", x: 320, y: 55, width: 40, height: 12 },
        ],
      },
    ];

    expect(extractTableRows(pages[0])).toEqual([
      ["Item", "Qty", "Total"],
      ["Paper", "4", "199.50"],
    ]);
    expect(excelColLetter(0)).toBe("A");
    expect(excelColLetter(26)).toBe("AA");
    expect(xmlEscape("a\x00b&c")).toBe("ab&amp;c");

    const xlsx = buildXlsx(pages);
    const files = readStoreZipEntries(xlsx);
    expect(files["[Content_Types].xml"]).toContain("spreadsheetml.sheet.main+xml");
    expect(files["xl/workbook.xml"]).toContain('name="Page 1"');
    expect(files["xl/worksheets/sheet1.xml"]).toContain('<c r="A1" t="inlineStr">');
    expect(files["xl/worksheets/sheet1.xml"]).toContain('<c r="B2"><v>4</v></c>');
    expect(files["xl/worksheets/sheet1.xml"]).toContain('<c r="C2"><v>199.50</v></c>');
  });
});

describe("self-hosted OCR traineddata (eng + tha)", () => {
  it("recognizes text and produces a searchable PDF using local public/ocr/lang/eng.traineddata.gz", async () => {
    const c = createCanvas(420, 120);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 420, 120);
    ctx.fillStyle = "#000000";
    ctx.font = "bold 44px sans-serif";
    ctx.fillText("PLAYDF OCR", 24, 76);
    const png = c.toBuffer("image/png");

    const worker = await createWorker("eng", OEM.LSTM_ONLY, {
      langPath: path.resolve(process.cwd(), "public/ocr/lang"),
      cacheMethod: "none",
      gzip: true,
    });
    try {
      const res = await worker.recognize(png, { pdfTitle: "scan" }, { text: true, pdf: true });
      expect(res.data.text.toUpperCase()).toContain("OCR");
      expect(res.data.pdf).toBeTruthy();
      const doc = await PDFDocument.load(Uint8Array.from(res.data.pdf!));
      expect(doc.getPageCount()).toBe(1);
    } finally {
      await worker.terminate();
    }
  }, 30_000);
});
