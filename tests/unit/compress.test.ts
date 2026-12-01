import { describe, expect, it } from "vitest";
import zlib from "node:zlib";
import { createCanvas, loadImage, ImageData } from "@napi-rs/canvas";
import { PDFDocument, PDFName, PDFRawStream, StandardFonts, degrees } from "pdf-lib";
import {
  compressPdf,
  fitWithin,
  type CodecSource,
  type ImageCodec,
} from "@/lib/pdf-tools/compress";

/** Node codec mirroring the browser OffscreenCanvas codec. */
const nodeCodec: ImageCodec = {
  async inflate(bytes) {
    return new Uint8Array(zlib.inflateSync(bytes));
  },
  async toJpeg(source: CodecSource, target) {
    const out = createCanvas(target.width, target.height);
    const octx = out.getContext("2d");
    if (source.kind === "jpeg") {
      const img = await loadImage(Buffer.from(source.bytes));
      octx.drawImage(img, 0, 0, target.width, target.height);
    } else {
      const { width, height, channels, pixels } = source;
      const rgba = new Uint8ClampedArray(width * height * 4);
      for (let p = 0; p < width * height; p++) {
        const s = p * channels;
        rgba[p * 4] = pixels[s];
        rgba[p * 4 + 1] = pixels[channels === 3 ? s + 1 : s];
        rgba[p * 4 + 2] = pixels[channels === 3 ? s + 2 : s];
        rgba[p * 4 + 3] = 255;
      }
      const src = createCanvas(width, height);
      src.getContext("2d").putImageData(new ImageData(rgba, width, height), 0, 0);
      octx.drawImage(src, 0, 0, target.width, target.height);
    }
    return new Uint8Array(await out.encode("jpeg", Math.round(target.quality * 100)));
  },
};

/** Deterministic "scan-like" noisy photo so JPEG has real entropy. */
function noisyCanvas(w: number, h: number) {
  const c = createCanvas(w, h);
  const ctx = c.getContext("2d");
  const data = ctx.createImageData(w, h);
  let seed = 7;
  for (let i = 0; i < w * h; i++) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const n = seed % 40;
    data.data[i * 4] = 200 + (n % 50);
    data.data[i * 4 + 1] = 190 + n;
    data.data[i * 4 + 2] = 180 + ((n * 3) % 60);
    data.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

async function scannedPdf(opts: { rotate?: number; cropBox?: boolean } = {}) {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const jpeg = await noisyCanvas(1800, 2400).encode("jpeg", 95);
  const img = await doc.embedJpg(jpeg);
  const page = doc.addPage([595, 842]);
  page.drawImage(img, { x: 0, y: 0, width: 595, height: 842 });
  page.drawText("Signature: ________", { x: 60, y: 120, size: 14, font });
  if (opts.rotate) page.setRotation(degrees(opts.rotate));
  if (opts.cropBox) page.setCropBox(20, 30, 500, 700);
  return doc.save();
}

async function flatePngPdf() {
  const doc = await PDFDocument.create();
  const png = await noisyCanvas(1200, 900).encode("png");
  const img = await doc.embedPng(png);
  const page = doc.addPage([842, 595]);
  page.drawImage(img, { x: 0, y: 0, width: 842, height: 595 });
  return doc.save();
}

function imageStreams(doc: PDFDocument) {
  return doc.context
    .enumerateIndirectObjects()
    .map(([, o]) => o)
    .filter(
      (o): o is PDFRawStream =>
        o instanceof PDFRawStream &&
        o.dict.lookup(PDFName.of("Subtype")) === PDFName.of("Image")
    );
}

describe("compressPdf (on-device image recompression)", () => {
  it("fitWithin keeps aspect ratio and never upscales", () => {
    expect(fitWithin(1000, 500, 2000)).toEqual({ width: 1000, height: 500 });
    expect(fitWithin(4000, 2000, 1000)).toEqual({ width: 1000, height: 500 });
  });

  it("shrinks a scanned JPEG PDF and keeps text, page size, and page count", async () => {
    const input = await scannedPdf();
    const { bytes, stats } = await compressPdf(input, "balanced", nodeCodec);
    expect(stats.keptOriginal).toBe(false);
    expect(stats.imagesRecompressed).toBe(1);
    expect(bytes.byteLength).toBeLessThan(input.byteLength * 0.8);

    const out = await PDFDocument.load(bytes);
    expect(out.getPageCount()).toBe(1);
    expect(out.getPage(0).getSize()).toEqual({ width: 595, height: 842 });
    const [img] = imageStreams(out);
    // 842pt / 72 * 150dpi = 1755 px max side
    expect(img.dict.lookup(PDFName.of("Height"))?.toString()).toBe("1755");
  });

  it("stronger levels produce smaller files", async () => {
    const input = await scannedPdf();
    const light = await compressPdf(input, "light", nodeCodec);
    const strong = await compressPdf(input, "strong", nodeCodec);
    expect(strong.bytes.byteLength).toBeLessThan(light.bytes.byteLength);
  });

  it("preserves /Rotate and CropBox", async () => {
    for (const rotate of [0, 90, 180, 270]) {
      const input = await scannedPdf({ rotate, cropBox: true });
      const { bytes } = await compressPdf(input, "strong", nodeCodec);
      const page = (await PDFDocument.load(bytes)).getPage(0);
      expect(page.getRotation().angle).toBe(rotate);
      expect(page.getCropBox()).toEqual({ x: 20, y: 30, width: 500, height: 700 });
    }
  });

  it("recompresses Flate (PNG-embedded) RGB images", async () => {
    const input = await flatePngPdf();
    const { bytes, stats } = await compressPdf(input, "balanced", nodeCodec);
    expect(stats.imagesRecompressed).toBe(1);
    expect(bytes.byteLength).toBeLessThan(input.byteLength);
    const [img] = imageStreams(await PDFDocument.load(bytes));
    expect(img.dict.lookup(PDFName.of("Filter"))).toBe(PDFName.of("DCTDecode"));
  });

  it("never returns a larger file (text-only PDF keeps original bytes)", async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    doc.addPage().drawText("Hello", { x: 50, y: 700, size: 12, font });
    const input = await doc.save({ useObjectStreams: true });
    const { bytes, stats } = await compressPdf(input, "strong", nodeCodec);
    expect(bytes.byteLength).toBeLessThanOrEqual(input.byteLength);
    expect(stats.imagesFound).toBe(0);
  });

  it("decodes JPEG output back to a valid image", async () => {
    const { bytes } = await compressPdf(await scannedPdf(), "strong", nodeCodec);
    const [img] = imageStreams(await PDFDocument.load(bytes));
    const decoded = await loadImage(Buffer.from(img.contents));
    expect(decoded.width).toBeGreaterThan(0);
  });
});
