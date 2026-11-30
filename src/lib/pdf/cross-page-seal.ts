import type { PdfField } from "./types";

export interface CrossPageSliceSpec {
  /** 1-based page number */
  page: number;
  /** Source pixel crop start X (inclusive) */
  srcX: number;
  /** Source pixel crop width */
  srcW: number;
  /** Normalized PDF placement box flush on the right edge */
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Computes exact, contiguous vertical slices of a single seal across `pageCount`
 * pages (骑缝章 / 간인) or across 2 pages/documents (割印).
 *
 * Guarantees:
 * - Zero pixel gaps and zero overlaps: `sum(s.srcW) === imgW` and `s[i+1].srcX === s[i].srcX + s[i].srcW`.
 * - Every slice lands at the exact same vertical `y` and `h`, flush against the right page edge (`x + w === 1`),
 *   so fanning or stacking the printed pages aligns the complete seal seamlessly.
 */
export function computeCrossPageSealSlices(options: {
  imgW: number;
  imgH: number;
  pageCount: number;
  /** Normalized Y top coordinate (0..0.85, default 0.42) */
  yFrac?: number;
  /** Total unsplit seal width as fraction of page width (default 0.14) */
  totalSealWidthFrac?: number;
  /** Page width / height aspect ratio (e.g. 0.707 for A4 portrait) */
  pageAspect?: number;
  /** Starting 1-based page number (default 1) */
  startPage?: number;
}): CrossPageSliceSpec[] {
  const n = Math.max(2, Math.floor(options.pageCount));
  const imgW = Math.max(n, Math.floor(options.imgW));
  const imgH = Math.max(1, Math.floor(options.imgH));
  const totalWFrac = Math.max(0.06, Math.min(0.28, options.totalSealWidthFrac ?? 0.14));
  const pageAspect = options.pageAspect ?? 0.707;
  const hFrac = Math.min(0.25, totalWFrac * (imgH / imgW) * pageAspect);
  const yFrac = Math.max(0.05, Math.min(1 - hFrac - 0.05, options.yFrac ?? 0.42));
  const startPage = Math.max(1, options.startPage ?? 1);

  const slices: CrossPageSliceSpec[] = [];
  for (let i = 0; i < n; i++) {
    const srcX = Math.round((i * imgW) / n);
    const srcXEnd = Math.round(((i + 1) * imgW) / n);
    const srcW = Math.max(1, srcXEnd - srcX);
    const wFrac = totalWFrac * (srcW / imgW);
    const xFrac = Math.max(0, 1 - wFrac);

    slices.push({
      page: startPage + i,
      srcX,
      srcW,
      x: xFrac,
      y: yFrac,
      w: wFrac,
      h: hFrac,
    });
  }
  return slices;
}

/**
 * Browser helper: loads a seal PNG data URL, slices it into `pageCount`
 * contiguous right-edge PNGs, and returns ready-to-place `PdfField[]` sharing a `groupId`.
 */
export async function buildCrossPageSealFieldsClient(options: {
  sealDataUrl: string;
  pageCount: number;
  yFrac?: number;
  pageAspect?: number;
  opacity?: number;
  /** "cross_page" splits across all pages 1..N; "split_two" splits 50/50 for 割印 across 2 pages */
  mode?: "cross_page" | "split_two";
  startPage?: number;
}): Promise<PdfField[]> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("SEAL_IMAGE_LOAD_FAILED"));
    el.src = options.sealDataUrl;
  });

  const targetCount = options.mode === "split_two" ? 2 : Math.max(2, options.pageCount);
  const specs = computeCrossPageSealSlices({
    imgW: img.naturalWidth || img.width,
    imgH: img.naturalHeight || img.height,
    pageCount: targetCount,
    yFrac: options.yFrac,
    pageAspect: options.pageAspect,
    startPage: options.startPage ?? 1,
  });

  const groupId = `cross_seal_${Date.now().toString(36)}`;
  const results: PdfField[] = [];

  for (const s of specs) {
    const canvas = document.createElement("canvas");
    canvas.width = s.srcW;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) continue;
    ctx.drawImage(
      img,
      s.srcX,
      0,
      s.srcW,
      canvas.height,
      0,
      0,
      s.srcW,
      canvas.height
    );
    results.push({
      id: `fld_cs_${s.page}_${Math.random().toString(36).slice(2, 7)}`,
      kind: "seal",
      page: s.page,
      x: s.x,
      y: s.y,
      w: s.w,
      h: s.h,
      required: false,
      groupId,
      label: options.mode === "split_two" ? "割印" : "骑缝章 / 간인",
      opacity: options.opacity ?? 0.9,
      imageDataUrl: canvas.toDataURL("image/png"),
      imageWidth: s.srcW,
      imageHeight: canvas.height,
    });
  }

  return results;
}
