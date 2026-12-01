"use client";

import { getPdfDocument } from "@/lib/pdf/pdfjs";
import {
  buildDocx,
  buildXlsx,
  extractParagraphsPerPage,
  extractTableRows,
  type ExtractedPage,
  type PositionedTextRun,
} from "./ooxml";

function applyTransform(m: readonly number[], x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/**
 * Extracts viewport-transformed text runs from every page of a PDF using pdf.js
 * entirely inside the browser. Zero uploads.
 */
export async function extractPdfPagesClient(
  pdfBytes: Uint8Array,
  onProgress?: (done: number, total: number) => void
): Promise<ExtractedPage[]> {
  const pdf = await getPdfDocument(pdfBytes);
  const total = pdf.numPages;
  const pages: ExtractedPage[] = [];

  for (let p = 1; p <= total; p++) {
    const page = await pdf.getPage(p);
    const vp = page.getViewport({ scale: 1 });
    const textContent = await page.getTextContent();
    const runs: PositionedTextRun[] = [];

    for (const item of textContent.items) {
      if (!("str" in item)) continue;
      const str = String(item.str || "");
      if (!str.trim()) continue;
      const tm = Array.isArray(item.transform) ? item.transform : [12, 0, 0, 12, 0, 0];
      const [vx, vy] = applyTransform(vp.transform, tm[4] ?? 0, tm[5] ?? 0);
      const fontHeight =
        Math.hypot(tm[2] ?? 0, tm[3] ?? 12) || Number(item.height) || 12;
      const width = Number(item.width) || str.length * fontHeight * 0.5;
      runs.push({ str, x: vx, y: vy, width, height: fontHeight });
    }

    pages.push({ pageNumber: p, runs });
    onProgress?.(p, total);
  }

  return pages;
}

export async function pdfToDocxClient(
  pdfBytes: Uint8Array,
  onProgress?: (done: number, total: number) => void
): Promise<{ bytes: Uint8Array; pageCount: number; paragraphCount: number }> {
  const pages = await extractPdfPagesClient(pdfBytes, onProgress);
  const paras = extractParagraphsPerPage(pages);
  const paragraphCount = paras.reduce((s, list) => s + list.length, 0);
  return {
    bytes: buildDocx(pages),
    pageCount: pages.length,
    paragraphCount,
  };
}

export async function pdfToXlsxClient(
  pdfBytes: Uint8Array,
  onProgress?: (done: number, total: number) => void
): Promise<{ bytes: Uint8Array; pageCount: number; rowCount: number }> {
  const pages = await extractPdfPagesClient(pdfBytes, onProgress);
  const rowCount = pages.reduce((s, p) => s + extractTableRows(p).length, 0);
  return {
    bytes: buildXlsx(pages),
    pageCount: pages.length,
    rowCount,
  };
}
