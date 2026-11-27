import { describe, it, expect } from "vitest";
import { PDFDocument, degrees } from "pdf-lib";
import { createCanvas } from "@napi-rs/canvas";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";
import { boxToPdf, computeSnap, sigBoxSize } from "@/lib/pdf/coords";

/** Generates a solid vivid-red PNG marker to detect exact pixel placement. */
function makeRedMarkerPng(width = 200, height = 100): Uint8Array {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e11d48";
  ctx.fillRect(0, 0, width, height);
  return new Uint8Array(canvas.toBuffer("image/png"));
}

/** Renders page 1 of a PDF with pdfjs onto a Node canvas and returns red-pixel bbox fractions. */
async function renderAndMeasureRedBox(pdfBytes: Uint8Array): Promise<{
  x: number;
  y: number;
  w: number;
  h: number;
  pixelCount: number;
}> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(pdfBytes),
    useSystemFonts: false,
    disableFontFace: true,
    enableXfa: false,
  });
  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(1);
  const viewport = page.getViewport({ scale: 1 });
  const width = Math.round(viewport.width);
  const height = Math.round(viewport.height);

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  await page.render({
    // @napi-rs/canvas 2D context is API-compatible with pdfjs render
    canvasContext: ctx as unknown as CanvasRenderingContext2D,
    canvas: canvas as unknown as HTMLCanvasElement,
    viewport,
  }).promise;

  const img = ctx.getImageData(0, 0, width, height).data;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;
  let pixelCount = 0;

  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const idx = (py * width + px) * 4;
      const r = img[idx];
      const g = img[idx + 1];
      const b = img[idx + 2];
      // Detect red marker (high R, low G and B)
      if (r > 180 && g < 80 && b < 110) {
        pixelCount++;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
    }
  }

  await loadingTask.destroy();

  return {
    x: minX / width,
    y: minY / height,
    w: (maxX - minX + 1) / width,
    h: (maxY - minY + 1) / height,
    pixelCount,
  };
}

describe("PDF coordinate conversion (rotations + CropBox)", () => {
  const markerPng = makeRedMarkerPng(200, 100);
  // Asymmetric target box so any rotation/axis flip fails immediately
  const target = { x: 0.62, y: 0.18, w: 0.24, h: 0.12 };

  for (const rot of [0, 90, 180, 270] as const) {
    it(`lands within ±2% for /Rotate ${rot} without CropBox offset`, async () => {
      const doc = await PDFDocument.create();
      const page = doc.addPage([595, 842]);
      page.setRotation(degrees(rot));

      const img = await doc.embedPng(markerPng);
      const rect = boxToPdf(page, target);
      page.drawImage(img, rect);

      const outBytes = await doc.save({ useObjectStreams: false });
      const actual = await renderAndMeasureRedBox(outBytes);

      expect(actual.pixelCount).toBeGreaterThan(200);
      expect(Math.abs(actual.x - target.x)).toBeLessThanOrEqual(0.02);
      expect(Math.abs(actual.y - target.y)).toBeLessThanOrEqual(0.02);
      expect(Math.abs(actual.w - target.w)).toBeLessThanOrEqual(0.02);
      expect(Math.abs(actual.h - target.h)).toBeLessThanOrEqual(0.02);
    });

    it(`lands within ±2% for /Rotate ${rot} WITH non-zero CropBox offset`, async () => {
      const doc = await PDFDocument.create();
      const page = doc.addPage([595, 842]);
      // Non-zero CropBox shifted from MediaBox origin
      page.setCropBox(45, 70, 460, 660);
      page.setRotation(degrees(rot));

      const img = await doc.embedPng(markerPng);
      const rect = boxToPdf(page, target);
      page.drawImage(img, rect);

      const outBytes = await doc.save({ useObjectStreams: false });
      const actual = await renderAndMeasureRedBox(outBytes);

      expect(actual.pixelCount).toBeGreaterThan(200);
      expect(Math.abs(actual.x - target.x)).toBeLessThanOrEqual(0.02);
      expect(Math.abs(actual.y - target.y)).toBeLessThanOrEqual(0.02);
      expect(Math.abs(actual.w - target.w)).toBeLessThanOrEqual(0.02);
      expect(Math.abs(actual.h - target.h)).toBeLessThanOrEqual(0.02);
    });
  }

  it("preserves signature aspect ratio in sigBoxSize", () => {
    const sz = sigBoxSize(600, 200, 595 / 842, 0.3);
    // (w * pageAspect) / h should equal 600 / 200 = 3.0
    const renderedRatio = (sz.w * (595 / 842)) / sz.h;
    expect(Math.abs(renderedRatio - 3.0)).toBeLessThan(0.01);
  });

  it("snaps boxes to sibling edges and page center", () => {
    const snapped = computeSnap(
      { x: 0.405, y: 0.205, w: 0.2, h: 0.1 },
      [{ x: 0.4, y: 0.5, w: 0.2, h: 0.1 }]
    );
    expect(snapped.x).toBeCloseTo(0.4, 3);
    expect(snapped.guides.some((g) => g.axis === "x")).toBe(true);
  });
});
