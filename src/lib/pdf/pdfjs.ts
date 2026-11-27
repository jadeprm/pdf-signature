"use client";

import type {
  DocumentInitParameters,
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  RenderTask,
} from "pdfjs-dist/types/src/display/api";
import type { GhostBox } from "./types";
import {
  detectGhostBoxesFromTextItems,
  type RawPdfTextItem,
} from "./auto-suggest";

type PdfJsModule = typeof import("pdfjs-dist");
type SafeDocumentInitParameters = DocumentInitParameters & {
  isEvalSupported?: boolean;
};

let pdfjsPromise: Promise<PdfJsModule> | null = null;
const docCache = new WeakMap<
  Uint8Array,
  { task: PDFDocumentLoadingTask; promise: Promise<PDFDocumentProxy> }
>();
const activeRenderTasks = new WeakMap<HTMLCanvasElement, RenderTask>();
const renderSeq = new WeakMap<HTMLCanvasElement, number>();

export async function loadPdfJs(): Promise<PdfJsModule> {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      return mod;
    });
  }
  return pdfjsPromise;
}

/**
 * Loads a PDFDocumentProxy with JS evaluation disabled (`isEvalSupported: false`)
 * and XFA disabled so untrusted PDFs cannot execute embedded scripts.
 */
export async function getPdfDocument(
  bytes: Uint8Array
): Promise<PDFDocumentProxy> {
  const cached = docCache.get(bytes);
  if (cached) return cached.promise;

  const pdfjs = await loadPdfJs();
  const params: SafeDocumentInitParameters = {
    data: bytes.slice(0),
    isEvalSupported: false,
    useSystemFonts: false,
    enableXfa: false,
  };
  const task = pdfjs.getDocument(params);

  const promise = task.promise.catch((err) => {
    if (docCache.get(bytes)?.task === task) docCache.delete(bytes);
    throw err;
  });

  docCache.set(bytes, { task, promise });
  return promise;
}

export function destroyPdfDocument(bytes: Uint8Array | null): void {
  if (!bytes) return;
  const cached = docCache.get(bytes);
  if (!cached) return;
  docCache.delete(bytes);
  void cached.task.destroy().catch(() => {});
}

export async function renderPdfPageToCanvas(
  bytes: Uint8Array,
  pageNumber: number,
  canvas: HTMLCanvasElement,
  targetCssWidth: number
): Promise<{
  pageCount: number;
  aspectRatio: number;
  cancelled: boolean;
}> {
  const seq = (renderSeq.get(canvas) ?? 0) + 1;
  renderSeq.set(canvas, seq);

  const prev = activeRenderTasks.get(canvas);
  if (prev) {
    try {
      prev.cancel();
    } catch {
      // ignore cancel errors
    }
    activeRenderTasks.delete(canvas);
  }

  const pdf = await getPdfDocument(bytes);
  if (renderSeq.get(canvas) !== seq) {
    return { pageCount: pdf.numPages, aspectRatio: 0.707, cancelled: true };
  }

  const clampedPage = Math.min(Math.max(1, pageNumber), pdf.numPages);
  const page = await pdf.getPage(clampedPage);
  if (renderSeq.get(canvas) !== seq) {
    return { pageCount: pdf.numPages, aspectRatio: 0.707, cancelled: true };
  }

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const natural = page.getViewport({ scale: 1 });
  const scale = (targetCssWidth / natural.width) * dpr;
  const viewport = page.getViewport({ scale });

  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  const task = page.render({
    canvas,
    canvasContext: ctx,
    viewport,
  });
  activeRenderTasks.set(canvas, task);

  try {
    await task.promise;
    if (activeRenderTasks.get(canvas) === task) {
      activeRenderTasks.delete(canvas);
    }
    return {
      pageCount: pdf.numPages,
      aspectRatio: natural.width / natural.height,
      cancelled: false,
    };
  } catch (err) {
    if (activeRenderTasks.get(canvas) === task) {
      activeRenderTasks.delete(canvas);
    }
    if (
      err &&
      typeof err === "object" &&
      "name" in err &&
      (err as { name: string }).name === "RenderingCancelledException"
    ) {
      return {
        pageCount: pdf.numPages,
        aspectRatio: natural.width / natural.height,
        cancelled: true,
      };
    }
    throw err;
  }
}

/**
 * Scans a PDF page's text content for Thai & English signature, name, and date
 * cues using full viewport affine transformation (handles /Rotate 0/90/180/270
 * and CropBox offsets accurately).
 */
export async function scanPageGhostBoxes(
  bytes: Uint8Array,
  pageNumber: number
): Promise<GhostBox[]> {
  try {
    const pdf = await getPdfDocument(bytes);
    const page = await pdf.getPage(pageNumber);
    const vp = page.getViewport({ scale: 1 });
    if (!vp.width || !vp.height) return [];

    const textContent = await page.getTextContent();
    const items: RawPdfTextItem[] = [];
    for (const item of textContent.items) {
      if (!("str" in item)) continue;
      items.push({
        str: String(item.str || ""),
        transform: Array.isArray(item.transform) ? item.transform : [12, 0, 0, 12, 0, 0],
        width: Number(item.width) || 0,
        height: Number(item.height) || 0,
      });
    }

    return detectGhostBoxesFromTextItems(
      items,
      { width: vp.width, height: vp.height, transform: vp.transform },
      pageNumber
    );
  } catch {
    return [];
  }
}
