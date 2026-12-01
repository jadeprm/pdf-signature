import { describe, expect, it } from "vitest";
import { createCanvas } from "@napi-rs/canvas";
import { PDFDocument } from "pdf-lib";
import { buildStoreZip, crc32 } from "@/lib/pdf-tools/zip";
import {
  detectImageMime,
  imagesToPdf,
  parseJpegExifOrientation,
} from "@/lib/pdf-tools/images-to-pdf";

function makePng(w: number, h: number): Uint8Array {
  const c = createCanvas(w, h);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#1d3f8f";
  ctx.fillRect(0, 0, w, h);
  return new Uint8Array(c.toBuffer("image/png"));
}

function makeJpegWithExifOrientation(w: number, h: number, orientation: number): Uint8Array {
  const c = createCanvas(w, h);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#c8102e";
  ctx.fillRect(0, 0, w, h);
  const raw = new Uint8Array(c.toBuffer("image/jpeg"));

  // Build minimal APP1 Exif segment (little-endian TIFF with 1 tag: 0x0112 Orientation)
  const app1 = new Uint8Array([
    0xff, 0xe1, // APP1 marker
    0x00, 0x22, // segment length = 34 (includes these 2 bytes)
    0x45, 0x78, 0x69, 0x66, 0x00, 0x00, // "Exif\0\0"
    0x49, 0x49, // "II" little-endian
    0x2a, 0x00, // 42
    0x08, 0x00, 0x00, 0x00, // IFD0 offset = 8
    0x01, 0x00, // 1 entry
    0x12, 0x01, // tag 0x0112 (Orientation)
    0x03, 0x00, // SHORT
    0x01, 0x00, 0x00, 0x00, // count = 1
    orientation & 0xff, 0x00, 0x00, 0x00, // value
    0x00, 0x00, 0x00, 0x00, // next IFD = 0
  ]);

  const out = new Uint8Array(2 + app1.length + (raw.length - 2));
  out.set(raw.subarray(0, 2), 0); // SOI FF D8
  out.set(app1, 2);
  out.set(raw.subarray(2), 2 + app1.length);
  return out;
}

describe("Phase 5 — STORE ZIP writer & Image-to-PDF engine", () => {
  it("computes standard CRC-32 and builds a valid STORE ZIP archive", () => {
    const check = new TextEncoder().encode("123456789");
    expect(crc32(check)).toBe(0xcbf43926);

    const a = new Uint8Array([1, 2, 3, 4]);
    const b = new Uint8Array([9, 8, 7]);
    const zip = buildStoreZip([
      { name: "page-01.jpg", bytes: a },
      { name: "page-02.png", bytes: b },
    ]);

    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    // Local header signature at byte 0
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    // End of central directory signature at zip.length - 22
    const eocd = zip.length - 22;
    expect(view.getUint32(eocd, true)).toBe(0x06054b50);
    expect(view.getUint16(eocd + 8, true)).toBe(2); // 2 entries
    expect(view.getUint16(eocd + 10, true)).toBe(2);
  });

  it("detects JPEG/PNG magic bytes and parses JPEG EXIF orientation 1..8", () => {
    const png = makePng(100, 60);
    const jpg6 = makeJpegWithExifOrientation(200, 100, 6);
    expect(detectImageMime(png)).toBe("image/png");
    expect(detectImageMime(jpg6)).toBe("image/jpeg");
    expect(parseJpegExifOrientation(jpg6)).toBe(6);
  });

  it("converts JPG/PNG to PDF honoring A4/Letter/Fit, margins, auto orientation, and EXIF rotation", async () => {
    // 200x100 JPEG with EXIF=6 (rotated 90° CW => visual aspect is 100x200 portrait!)
    const exifPortraitJpg = makeJpegWithExifOrientation(200, 100, 6);
    const widePng = makePng(300, 150);

    const a4Bytes = await imagesToPdf(
      [{ bytes: exifPortraitJpg }, { bytes: widePng }],
      { pageSize: "a4", marginPt: 36, orientation: "auto" }
    );
    const a4Doc = await PDFDocument.load(a4Bytes);
    expect(a4Doc.getPageCount()).toBe(2);
    // Page 1 visual is portrait -> A4 portrait (595 x 842)
    expect(Math.round(a4Doc.getPage(0).getWidth())).toBe(595);
    expect(Math.round(a4Doc.getPage(0).getHeight())).toBe(842);
    // Page 2 visual is landscape -> A4 landscape (842 x 595)
    expect(Math.round(a4Doc.getPage(1).getWidth())).toBe(842);
    expect(Math.round(a4Doc.getPage(1).getHeight())).toBe(595);

    const letterBytes = await imagesToPdf([{ bytes: widePng }], {
      pageSize: "letter",
      marginPt: 18,
      orientation: "portrait",
    });
    const letterDoc = await PDFDocument.load(letterBytes);
    expect(Math.round(letterDoc.getPage(0).getWidth())).toBe(612);
    expect(Math.round(letterDoc.getPage(0).getHeight())).toBe(792);

    const fitBytes = await imagesToPdf([{ bytes: widePng }], {
      pageSize: "fit",
      marginPt: 10,
      orientation: "auto",
    });
    const fitDoc = await PDFDocument.load(fitBytes);
    expect(Math.round(fitDoc.getPage(0).getWidth())).toBe(320);
    expect(Math.round(fitDoc.getPage(0).getHeight())).toBe(170);
  });
});
