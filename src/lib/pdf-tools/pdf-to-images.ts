"use client";

import { getPdfDocument } from "@/lib/pdf/pdfjs";

export type PdfExportImageFormat = "jpeg" | "png";
export type PdfExportDpi = 72 | 150 | 300;

export interface RenderedPageImage {
  pageNumber: number;
  name: string;
  mime: "image/jpeg" | "image/png";
  bytes: Uint8Array;
}

/**
 * Renders every page of a PDF locally using pdf.js at the chosen DPI (72/150/300)
 * and encodes each page as JPG or PNG on-device. Zero network requests.
 */
export async function renderPdfToImagesClient(
  pdfBytes: Uint8Array,
  stem: string,
  options: {
    format: PdfExportImageFormat;
    dpi: PdfExportDpi;
    quality?: number;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<RenderedPageImage[]> {
  const pdf = await getPdfDocument(pdfBytes);
  const total = pdf.numPages;
  const mime: "image/jpeg" | "image/png" =
    options.format === "png" ? "image/png" : "image/jpeg";
  const ext = options.format === "png" ? "png" : "jpg";
  const scale = options.dpi / 72;
  const quality = options.quality ?? 0.9;
  const padLen = Math.max(2, String(total).length);

  const out: RenderedPageImage[] = [];
  const canvas = document.createElement("canvas");

  for (let p = 1; p <= total; p++) {
    const page = await pdf.getPage(p);
    const vp = page.getViewport({ scale });
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("CANVAS_UNAVAILABLE");

    if (mime === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    await page.render({ canvas, canvasContext: ctx, viewport: vp }).promise;

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, mime, mime === "image/jpeg" ? quality : undefined)
    );
    if (!blob) throw new Error("ENCODE_FAILED");
    const bytes = new Uint8Array(await blob.arrayBuffer());

    out.push({
      pageNumber: p,
      name: `${stem}-p${String(p).padStart(padLen, "0")}.${ext}`,
      mime,
      bytes,
    });
    options.onProgress?.(p, total);
  }

  return out;
}
