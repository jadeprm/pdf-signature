"use client";

import type {
  DocumentInitParameters,
  PDFDocumentLoadingTask,
  PDFDocumentProxy,
  RenderTask,
} from "pdfjs-dist/types/src/display/api";
import type { GhostBox } from "./types";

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

const SIGNATURE_CUE_RE =
  /ลงชื่อ|ลงนาม|signature|sign\s*here|\(\s*[.\u2026_…]{3,}\s*\)|[.\u2026_]{6,}/i;
const SIGNATURE_LABEL_RE = /ลงชื่อ|ลงนาม|signature|sign\s*here/i;

/**
 * Scans a PDF page's text content for common Thai & English signature cues
 * ("ลงชื่อ", "ลงนาม", "Signature", "Sign here", or dotted lines inside
 * parentheses) and returns top-left fractional ghost boxes.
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
    const found: GhostBox[] = [];

    for (const item of textContent.items) {
      if (!("str" in item)) continue;
      const str = String(item.str || "").trim();
      if (!str || !SIGNATURE_CUE_RE.test(str)) continue;

      const tr = item.transform || [1, 0, 0, 1, 0, 0];
      const tx = Number(tr[4]) || 0;
      const ty = Number(tr[5]) || 0;
      const iw = Math.max(20, Number(item.width) || 80);
      const ih = Math.max(10, Math.abs(Number(tr[3])) || Number(item.height) || 14);

      const [a, b, c, d, e, f] = vp.transform;
      const p1x = a * tx + c * ty + e;
      const p1y = b * tx + d * ty + f;
      const p2x = a * (tx + iw) + c * (ty + ih) + e;
      const p2y = b * (tx + iw) + d * (ty + ih) + f;
      const x0 = Math.min(p1x, p2x) / vp.width;
      const x1 = Math.max(p1x, p2x) / vp.width;
      const y0 = Math.min(p1y, p2y) / vp.height;

      const w = 0.22;
      const h = 0.065;
      const isLabel = SIGNATURE_LABEL_RE.test(str);

      const gx = isLabel
        ? Math.max(0, Math.min(1 - w, x1 + 0.01))
        : Math.max(0, Math.min(1 - w, (x0 + x1) / 2 - w / 2));
      const gy = isLabel
        ? Math.max(0, Math.min(1 - h, y0 - h * 0.45))
        : Math.max(0, Math.min(1 - h, y0 - h * 0.85));

      const dup = found.some(
        (g) => Math.abs(g.x - gx) < 0.12 && Math.abs(g.y - gy) < 0.05
      );
      if (!dup) {
        found.push({
          id: `ghost-${pageNumber}-${found.length}`,
          page: pageNumber,
          x: gx,
          y: gy,
          w,
          h,
          cue: str.slice(0, 32),
        });
      }
    }

    return found;
  } catch {
    return [];
  }
}
