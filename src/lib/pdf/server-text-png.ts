import fs from "node:fs";
import path from "node:path";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";

/**
 * Complex-script detection & server-side PNG shaping via @napi-rs/canvas (Skia/HarfBuzz)
 * so Devanagari conjuncts (क्षत्रिय, श्रीमती), Bengali (ক্ষ্ম, শ্রী), Urdu RTL
 * (محمد عبداللہ), Japanese (髙橋), and Korean (김민준) render cleanly on both
 * server-flattened PDF fields and the audit trail page without relying on pdfkit's
 * limited shaping engine.
 */

const DEVANAGARI_RE = /[\u0900-\u097F]/;
const BENGALI_RE = /[\u0980-\u09FF]/;
const ARABIC_URDU_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const CJK_RE = /[\u3000-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF]/;

export function needsComplexScriptPng(text: string): boolean {
  return (
    DEVANAGARI_RE.test(text) ||
    BENGALI_RE.test(text) ||
    ARABIC_URDU_RE.test(text) ||
    CJK_RE.test(text)
  );
}

export function isRtlScriptText(text: string): boolean {
  return ARABIC_URDU_RE.test(text);
}

let fontsRegistered = false;

function registerServerScriptFonts(): void {
  if (fontsRegistered) return;
  fontsRegistered = true;

  const root = process.cwd();
  const candidates: Array<[string, string]> = [
    [
      "Noto Sans Devanagari",
      path.join(
        root,
        "node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff2"
      ),
    ],
    [
      "Noto Sans Devanagari",
      path.join(
        root,
        "node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-700-normal.woff2"
      ),
    ],
    [
      "Noto Sans Bengali",
      path.join(
        root,
        "node_modules/@fontsource/noto-sans-bengali/files/noto-sans-bengali-bengali-400-normal.woff2"
      ),
    ],
    [
      "Noto Sans Bengali",
      path.join(
        root,
        "node_modules/@fontsource/noto-sans-bengali/files/noto-sans-bengali-bengali-700-normal.woff2"
      ),
    ],
    [
      "Noto Naskh Arabic",
      path.join(
        root,
        "node_modules/@fontsource/noto-naskh-arabic/files/noto-naskh-arabic-arabic-400-normal.woff2"
      ),
    ],
    [
      "Noto Nastaliq Urdu",
      path.join(
        root,
        "node_modules/@fontsource/noto-nastaliq-urdu/files/noto-nastaliq-urdu-arabic-400-normal.woff2"
      ),
    ],
    [
      "Anuphan",
      path.join(
        root,
        "node_modules/@fontsource/anuphan/files/anuphan-latin-400-normal.woff2"
      ),
    ],
  ];

  for (const [family, filePath] of candidates) {
    try {
      if (fs.existsSync(filePath)) {
        GlobalFonts.registerFromPath(filePath, family);
      }
    } catch {
      // ignore missing/unsupported woff2 on specific platforms; Skia falls back to system fonts
    }
  }
}

function selectFontFamilyForText(text: string): string {
  if (ARABIC_URDU_RE.test(text)) {
    return '"Noto Naskh Arabic", "Noto Nastaliq Urdu", "Geeza Pro", "Arial", sans-serif';
  }
  if (DEVANAGARI_RE.test(text)) {
    return '"Noto Sans Devanagari", "Kohinoor Devanagari", "Devanagari Sangam MN", sans-serif';
  }
  if (BENGALI_RE.test(text)) {
    return '"Noto Sans Bengali", "Kohinoor Bangla", "Bangla Sangam MN", sans-serif';
  }
  if (CJK_RE.test(text)) {
    return '"PingFang SC", "Hiragino Sans", "Apple SD Gothic Neo", "Noto Sans CJK SC", "Noto Sans CJK JP", "Noto Sans CJK KR", sans-serif';
  }
  return '"Anuphan", "Helvetica", sans-serif';
}

export interface RenderedTextPng {
  pngBytes: Uint8Array;
  widthPx: number;
  heightPx: number;
  inkBounds: { minX: number; minY: number; maxX: number; maxY: number } | null;
}

/**
 * Renders one or more lines of complex-script text into a crisp 3x transparent PNG
 * server-side with full RTL/HarfBuzz shaping via Skia (`@napi-rs/canvas`).
 */
export function renderComplexScriptTextToPng(options: {
  lines: string[];
  widthPt: number;
  heightPt: number;
  color?: string;
  align?: "left" | "center" | "right";
  fontSizePt?: number;
  scale?: number;
}): RenderedTextPng {
  registerServerScriptFonts();

  const scale = options.scale ?? 3;
  const pxW = Math.max(36, Math.round(options.widthPt * scale));
  const pxH = Math.max(24, Math.round(options.heightPt * scale));

  const canvas = createCanvas(pxW, pxH);
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, pxW, pxH);

  const cleanLines = options.lines.map((l) => l.trim()).filter(Boolean);
  if (cleanLines.length === 0) {
    return {
      pngBytes: new Uint8Array(canvas.toBuffer("image/png")),
      widthPx: pxW,
      heightPx: pxH,
      inkBounds: null,
    };
  }

  const joined = cleanLines.join(" ");
  const isRtl = isRtlScriptText(joined);
  const fontFamily = selectFontFamilyForText(joined);

  const padX = Math.max(4, Math.round(3 * scale));
  const availW = Math.max(12, pxW - padX * 2);
  const availH = Math.max(12, pxH - Math.round(4 * scale));

  let fontSize = options.fontSizePt
    ? Math.round(options.fontSizePt * scale)
    : Math.min(
        Math.round(16 * scale),
        Math.max(
          Math.round(8 * scale),
          Math.floor((availH / cleanLines.length) * (isRtl ? 0.56 : 0.66))
        )
      );

  ctx.direction = isRtl ? "rtl" : "ltr";
  ctx.font = `500 ${fontSize}px ${fontFamily}`;

  for (const line of cleanLines) {
    const measured = ctx.measureText(line).width;
    if (measured > availW && measured > 0) {
      fontSize = Math.max(
        Math.round(6 * scale),
        Math.floor(fontSize * (availW / measured))
      );
      ctx.font = `500 ${fontSize}px ${fontFamily}`;
    }
  }

  ctx.fillStyle = options.color || "#14213d";
  ctx.textBaseline = "middle";
  const effectiveAlign =
    options.align === "center"
      ? "center"
      : options.align === "right" || isRtl
        ? "right"
        : "left";
  ctx.textAlign = effectiveAlign;

  const lineHeight = fontSize * (isRtl ? 1.5 : 1.3);
  const totalH = lineHeight * cleanLines.length;
  const startY = (pxH - totalH) / 2 + lineHeight / 2;
  const drawX =
    effectiveAlign === "center"
      ? pxW / 2
      : effectiveAlign === "right"
        ? pxW - padX
        : padX;

  cleanLines.forEach((line, i) => {
    ctx.fillText(line, drawX, startY + i * lineHeight);
  });

  // Compute non-transparent ink bounding box for visual/regression verification
  const imgData = ctx.getImageData(0, 0, pxW, pxH).data;
  let minX = pxW;
  let minY = pxH;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < pxH; y++) {
    for (let x = 0; x < pxW; x++) {
      if (imgData[(y * pxW + x) * 4 + 3] > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  return {
    pngBytes: new Uint8Array(canvas.toBuffer("image/png")),
    widthPx: pxW,
    heightPx: pxH,
    inkBounds: maxX >= minX ? { minX, minY, maxX, maxY } : null,
  };
}
