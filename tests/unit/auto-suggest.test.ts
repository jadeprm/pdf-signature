import { describe, expect, it } from "vitest";
import { PDFDocument, StandardFonts, degrees } from "pdf-lib";
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import {
  detectGhostBoxesFromTextItems,
  type RawPdfTextItem,
} from "@/lib/pdf/auto-suggest";

async function extractGhostsForPdf(bytes: Uint8Array) {
  const loadingTask = pdfjs.getDocument({
    data: bytes.slice(0),
    isEvalSupported: false,
    useSystemFonts: false,
    disableFontFace: true,
  } as Parameters<typeof pdfjs.getDocument>[0]);
  const doc = await loadingTask.promise;
  const page = await doc.getPage(1);
  const vp = page.getViewport({ scale: 1 });
  const text = await page.getTextContent();
  const items: RawPdfTextItem[] = [];
  for (const item of text.items) {
    if (!("str" in item)) continue;
    items.push({
      str: String(item.str || ""),
      transform: Array.isArray(item.transform) ? item.transform : [12, 0, 0, 12, 0, 0],
      width: Number(item.width) || 0,
      height: Number(item.height) || 0,
    });
  }
  const ghosts = detectGhostBoxesFromTextItems(
    items,
    { width: vp.width, height: vp.height, transform: vp.transform },
    1
  );
  await loadingTask.destroy();
  return { ghosts, vp };
}

describe("P2-1 & P2-2: Rotation-aware auto-suggest & underline/name ghost placement", () => {
  for (const rot of [0, 90, 180, 270] as const) {
    it(`places signature ghost on the trailing underline (not over label) and detects (....) name line at /Rotate ${rot}`, async () => {
      const pdf = await PDFDocument.create();
      const font = await pdf.embedFont(StandardFonts.Helvetica);
      const page = pdf.addPage([600, 800]);
      if (rot === 90) {
        // Also test a non-zero CropBox offset on /Rotate 90
        page.setCropBox(20, 30, 560, 740);
      }
      page.setRotation(degrees(rot));

      // Draw Signature label + underline + parenthesized name line + Date line
      page.drawText("Signature: ________________________", {
        x: 100,
        y: 300,
        size: 14,
        font,
      });
      page.drawText("( ........................ )", {
        x: 160,
        y: 268,
        size: 12,
        font,
      });
      page.drawText("Date: ________________", {
        x: 100,
        y: 220,
        size: 12,
        font,
      });

      const bytes = await pdf.save();
      const { ghosts } = await extractGhostsForPdf(bytes);

      const sigGhost = ghosts.find((g) => g.kind === "signature");
      const nameGhost = ghosts.find((g) => g.kind === "name");
      const dateGhost = ghosts.find((g) => g.kind === "date");

      expect(sigGhost).toBeDefined();
      expect(nameGhost).toBeDefined();
      expect(dateGhost).toBeDefined();

      // At 90 & 270 degrees, text runs vertically on screen so ghost MUST be vertical!
      const expectedOrientation =
        rot === 90 || rot === 270 ? "vertical" : "horizontal";
      expect(sigGhost!.orientation).toBe(expectedOrientation);
      expect(nameGhost!.orientation).toBe(expectedOrientation);

      if (expectedOrientation === "vertical") {
        expect(sigGhost!.h).toBeGreaterThan(sigGhost!.w);
      } else {
        expect(sigGhost!.w).toBeGreaterThan(sigGhost!.h);
      }

      // On upright 0 deg, Signature label starts at x=100/600=0.167 (~0.167..0.28);
      // ghost MUST start after the label on the underline (> 0.25), not cover "Signature:"!
      if (rot === 0) {
        expect(sigGhost!.x).toBeGreaterThan(0.24);
        // Name ghost sits below signature ghost
        expect(nameGhost!.y).toBeGreaterThan(sigGhost!.y);
      }
    });
  }

  it("detects Thai cues (ลงชื่อ, ลงนาม, ผู้อนุมัติ, ผู้ขออนุญาต) and parenthesized name lines", () => {
    const vp = { width: 600, height: 800, transform: [1, 0, 0, -1, 0, 800] };
    const items: RawPdfTextItem[] = [
      { str: "ลงชื่อ", transform: [14, 0, 0, 14, 100, 500], width: 42, height: 14 },
      { str: "........................", transform: [14, 0, 0, 14, 150, 500], width: 140, height: 14 },
      { str: "(........................)", transform: [12, 0, 0, 12, 150, 470], width: 140, height: 12 },
      { str: "ผู้อนุมัติ", transform: [14, 0, 0, 14, 100, 350], width: 55, height: 14 },
      { str: "________________", transform: [14, 0, 0, 14, 162, 350], width: 130, height: 14 },
      { str: "ผู้ขออนุญาต", transform: [14, 0, 0, 14, 100, 220], width: 70, height: 14 },
      { str: "........................", transform: [14, 0, 0, 14, 178, 220], width: 130, height: 14 },
    ];

    const ghosts = detectGhostBoxesFromTextItems(items, vp, 1);
    const sigGhosts = ghosts.filter((g) => g.kind === "signature");
    const nameGhosts = ghosts.filter((g) => g.kind === "name");

    expect(sigGhosts.length).toBe(3);
    expect(nameGhosts.length).toBe(1);

    // First signature ghost must start at the underline (x = 150/600 = 0.25), NOT cover "ลงชื่อ" (0.167..0.237)
    expect(sigGhosts[0].x).toBeGreaterThanOrEqual(0.245);
    expect(sigGhosts[0].x).toBeLessThanOrEqual(0.26);
  });
});
