import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { toNativeDigits } from "@/lib/pdf/dates";
import type { NumeralSystem } from "@/lib/pdf/types";

/**
 * On-device PDF page numbering engine.
 *
 * Supports Latin, Thai (๐-๙), Devanagari (०-९), Bengali (০-৯), and Urdu/Eastern
 * Arabic-Indic (۰-۹) numerals. Any non-ASCII label MUST be rasterized to PNG
 * via `renderLabel` (or pre-rendered `stamps`) so complex scripts never touch
 * pdf-lib's WinAnsi `drawText`.
 */

export type PageNumberPosition =
  | "bottom-center"
  | "bottom-left"
  | "bottom-right"
  | "top-center"
  | "top-left"
  | "top-right";

export type PageNumberFormatPreset = "{n}" | "{n} / {total}" | "Page {n} of {total}";

export interface PageNumberOptions {
  position?: PageNumberPosition;
  /** Template containing `{n}` and optional `{total}` (default `"{n} / {total}"`) */
  format?: string;
  /** Number assigned to the first stamped page (default 1) */
  startNumber?: number;
  numeralSystem?: NumeralSystem;
  /** Font size in pt for ASCII fallback and label box sizing (default 11) */
  fontSize?: number;
  /** Margin from page edge in pt (default 24) */
  marginPt?: number;
  /** 0-based page indices to number; undefined = all pages */
  pages?: number[];
}

export interface PageNumberStamp {
  pageIndex: number;
  pngBytes: Uint8Array;
  widthPt: number;
  heightPt: number;
}

export type RenderPageNumberFn = (
  text: string,
  options: { widthPt: number; heightPt: number; align: "left" | "center" | "right" }
) => Promise<Uint8Array>;

const ASCII_ONLY = /^[\x20-\x7E]+$/;

export function formatPageNumberLabel(
  pageOrdinal: number,
  totalPages: number,
  options: Pick<PageNumberOptions, "format" | "startNumber" | "numeralSystem"> = {}
): string {
  const start = Math.max(1, Math.floor(options.startNumber ?? 1));
  const template = options.format?.trim() || "{n} / {total}";
  const n = start + pageOrdinal;
  const raw = template
    .replace(/\{n\}/g, String(n))
    .replace(/\{total\}/g, String(totalPages));
  return toNativeDigits(raw, options.numeralSystem ?? "latin");
}

export function alignForPosition(position: PageNumberPosition): "left" | "center" | "right" {
  if (position.endsWith("left")) return "left";
  if (position.endsWith("right")) return "right";
  return "center";
}

function boxCoords(
  crop: { x: number; y: number; width: number; height: number },
  position: PageNumberPosition,
  boxW: number,
  boxH: number,
  margin: number
): { x: number; y: number } {
  const isTop = position.startsWith("top");
  const y = isTop ? crop.y + crop.height - margin - boxH : crop.y + margin;

  if (position.endsWith("left")) {
    return { x: crop.x + margin, y };
  }
  if (position.endsWith("right")) {
    return { x: crop.x + crop.width - margin - boxW, y };
  }
  return { x: crop.x + (crop.width - boxW) / 2, y };
}

/**
 * Stamps pre-rendered PNG labels onto pages (used by the web worker so canvas
 * font shaping runs on the main thread while pdf-lib runs off-thread).
 */
export async function applyPageNumberStamps(
  pdfBytes: Uint8Array,
  stamps: PageNumberStamp[],
  options: Pick<PageNumberOptions, "position" | "marginPt"> = {}
): Promise<Uint8Array> {
  if (stamps.length === 0) throw new Error("NO_PAGES");
  const doc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const pages = doc.getPages();
  const position: PageNumberPosition = options.position ?? "bottom-center";
  const margin = Math.max(8, options.marginPt ?? 24);

  for (const s of stamps) {
    const page = pages[s.pageIndex];
    if (!page) continue;
    const img = await doc.embedPng(s.pngBytes);
    const crop = page.getCropBox();
    const { x, y } = boxCoords(crop, position, s.widthPt, s.heightPt, margin);
    page.drawImage(img, { x, y, width: s.widthPt, height: s.heightPt });
  }

  return doc.save({ useObjectStreams: true });
}

/**
 * Adds page numbers to a PDF. Uses `renderLabel` whenever provided or whenever
 * a label contains non-ASCII characters (Thai/Devanagari/Bengali/Urdu/CJK).
 */
export async function applyPageNumbers(
  pdfBytes: Uint8Array,
  options: PageNumberOptions = {},
  renderLabel?: RenderPageNumberFn
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const pages = doc.getPages();
  const totalPages = pages.length;
  const position: PageNumberPosition = options.position ?? "bottom-center";
  const margin = Math.max(8, options.marginPt ?? 24);
  const fontSize = Math.max(7, Math.min(28, options.fontSize ?? 11));
  const align = alignForPosition(position);

  const targetIndices =
    options.pages && options.pages.length > 0
      ? options.pages.filter((i) => i >= 0 && i < totalPages)
      : pages.map((_, i) => i);

  if (targetIndices.length === 0) throw new Error("RANGE_INVALID");

  let asciiFont: Awaited<ReturnType<PDFDocument["embedFont"]>> | null = null;

  for (let ordinal = 0; ordinal < targetIndices.length; ordinal++) {
    const pageIdx = targetIndices[ordinal];
    const page = pages[pageIdx];
    const crop = page.getCropBox();
    const label = formatPageNumberLabel(ordinal, totalPages, options);

    if (renderLabel || !ASCII_ONLY.test(label)) {
      if (!renderLabel) {
        throw new Error("NON_ASCII_REQUIRES_RENDERER");
      }
      const boxW = Math.min(crop.width - margin * 2, Math.max(90, label.length * fontSize * 0.9 + 24));
      const boxH = Math.max(18, fontSize * 1.9);
      const pngBytes = await renderLabel(label, { widthPt: boxW, heightPt: boxH, align });
      const img = await doc.embedPng(pngBytes);
      const { x, y } = boxCoords(crop, position, boxW, boxH, margin);
      page.drawImage(img, { x, y, width: boxW, height: boxH });
    } else {
      asciiFont ??= await doc.embedFont(StandardFonts.Helvetica);
      const textW = asciiFont.widthOfTextAtSize(label, fontSize);
      const { x, y } = boxCoords(crop, position, textW, fontSize, margin);
      page.drawText(label, {
        x,
        y,
        size: fontSize,
        font: asciiFont,
        color: rgb(0.08, 0.13, 0.24),
      });
    }
  }

  return doc.save({ useObjectStreams: true });
}
