"use client";

import { renderPdfToImagesClient, type PdfExportDpi } from "./pdf-to-images";
import { mergePdfs } from "./page-ops";

export type OcrLang = "eng" | "tha" | "eng+tha";

export interface OcrPdfResult {
  pdfBytes: Uint8Array;
  text: string;
  pageCount: number;
}

/**
 * Runs 100% self-hosted Tesseract.js OCR inside the browser tab.
 * All assets (`/ocr/worker.min.js`, `/ocr/core/*`, `/ocr/lang/*.traineddata.gz`)
 * are served from `'self'`, keeping `/editor/*` CSP `connect-src 'self' blob:`.
 */
export async function ocrPdfClient(
  pdfBytes: Uint8Array,
  stem: string,
  options: {
    lang: OcrLang;
    dpi?: PdfExportDpi;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<OcrPdfResult> {
  const dpi = options.dpi ?? 150;
  const images = await renderPdfToImagesClient(pdfBytes, stem, {
    format: "png",
    dpi,
    onProgress: (done, total) => options.onProgress?.(done, total * 2),
  });

  const { createWorker, OEM } = await import("tesseract.js");
  const worker = await createWorker(options.lang, OEM.LSTM_ONLY, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr/core",
    langPath: "/ocr/lang",
    workerBlobURL: false,
    gzip: true,
  });

  const pagePdfs: Uint8Array[] = [];
  const texts: string[] = [];

  try {
    const total = images.length;
    for (let i = 0; i < total; i++) {
      const img = images[i];
      const blob = new Blob([new Uint8Array(img.bytes)], { type: "image/png" });
      const res = await worker.recognize(
        blob,
        { pdfTitle: stem },
        { text: true, pdf: true }
      );
      if (res.data.pdf && res.data.pdf.length > 0) {
        pagePdfs.push(Uint8Array.from(res.data.pdf));
      }
      texts.push(res.data.text.trim());
      options.onProgress?.(total + i + 1, total * 2);
    }
  } finally {
    await worker.terminate();
  }

  if (pagePdfs.length === 0) {
    throw new Error("PROCESS_FAILED");
  }

  const merged = pagePdfs.length === 1 ? pagePdfs[0] : await mergePdfs(pagePdfs);
  return {
    pdfBytes: merged,
    text: texts.join("\n\n"),
    pageCount: pagePdfs.length,
  };
}
