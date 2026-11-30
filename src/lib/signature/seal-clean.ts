export type SealInkMode = "auto" | "red" | "blue" | "black";

export interface SealCleanOptions {
  inkMode?: SealInkMode;
  /** Luminance cutoff (150..245) above which paper background becomes transparent. Default 220 */
  threshold?: number;
  /** Target opacity multiplier (0.2..1.0). Default 0.92 */
  opacity?: number;
  /** Tight crop padding in px. Default 6 */
  padding?: number;
}

export interface CleanedRgbaResult {
  empty: boolean;
  data: Uint8ClampedArray;
  width: number;
  height: number;
  cropX: number;
  cropY: number;
  cropW: number;
  cropH: number;
}

/**
 * Pure pixel-level ink isolation and background removal for company/personal seals.
 * - `red`: isolates vermilion/red hanko & chop ink while removing white paper and black/gray lines.
 * - `blue`: isolates blue/indigo rubber stamp ink while removing paper and black/gray lines.
 * - `black`: removes light paper background and keeps dark ink.
 * - `auto`: keeps either strongly colored ink (red/blue/purple) or dark ink, removing light gray/white paper.
 */
export function cleanSealRgba(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  options: SealCleanOptions = {}
): CleanedRgbaResult {
  const inkMode = options.inkMode ?? "auto";
  const threshold = Math.max(120, Math.min(250, options.threshold ?? 220));
  const opacity = Math.max(0.2, Math.min(1, options.opacity ?? 0.92));
  const padding = Math.max(0, options.padding ?? 6);

  const out = new Uint8ClampedArray(src.length);
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const r = src[idx];
      const g = src[idx + 1];
      const b = src[idx + 2];
      const a = src[idx + 3];

      if (a < 10) {
        out[idx + 3] = 0;
        continue;
      }

      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const chroma = maxC - minC;

      let alphaFactor = 0;

      if (inkMode === "red") {
        const redness = r - Math.max(g, b);
        if (redness >= 22 && lum < threshold + 15) {
          // Soft ramp for clean anti-aliased seal edges
          alphaFactor = Math.min(1, (redness - 16) / 60);
        }
      } else if (inkMode === "blue") {
        const blueness = b - Math.max(r, g * 0.95);
        if (blueness >= 22 && lum < threshold + 15) {
          alphaFactor = Math.min(1, (blueness - 16) / 55);
        }
      } else if (inkMode === "black") {
        if (lum < threshold) {
          alphaFactor = Math.min(1, (threshold - lum) / 55);
        }
      } else {
        // auto: preserve colored ink even at moderate brightness, and dark ink below threshold
        if (chroma >= 28 && lum < threshold + 12) {
          alphaFactor = Math.min(1, (chroma - 18) / 55);
        } else if (lum < threshold - 10) {
          alphaFactor = Math.min(1, (threshold - 10 - lum) / 55);
        }
      }

      const finalAlpha = Math.round(a * alphaFactor * opacity);
      if (finalAlpha > 10) {
        out[idx] = r;
        out[idx + 1] = g;
        out[idx + 2] = b;
        out[idx + 3] = finalAlpha;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      } else {
        out[idx + 3] = 0;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return {
      empty: true,
      data: out,
      width,
      height,
      cropX: 0,
      cropY: 0,
      cropW: 0,
      cropH: 0,
    };
  }

  const cropX = Math.max(0, minX - padding);
  const cropY = Math.max(0, minY - padding);
  const cropW = Math.min(width - cropX, maxX - minX + 1 + padding * 2);
  const cropH = Math.min(height - cropY, maxY - minY + 1 + padding * 2);

  return {
    empty: false,
    data: out,
    width,
    height,
    cropX,
    cropY,
    cropW,
    cropH,
  };
}

/**
 * Browser canvas wrapper that isolates seal ink, removes paper background,
 * applies opacity, and crops tightly to a transparent PNG data URL.
 */
export function cleanSealCanvasToPngDataUrl(
  sourceCanvas: HTMLCanvasElement,
  options: SealCleanOptions = {}
): { empty: boolean; dataUrl: string; width: number; height: number } {
  const ctx = sourceCanvas.getContext("2d", { willReadFrequently: true });
  if (!ctx || !sourceCanvas.width || !sourceCanvas.height) {
    return { empty: true, dataUrl: "", width: 0, height: 0 };
  }

  const imgData = ctx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
  const cleaned = cleanSealRgba(
    imgData.data,
    sourceCanvas.width,
    sourceCanvas.height,
    options
  );
  if (cleaned.empty) {
    return { empty: true, dataUrl: "", width: 0, height: 0 };
  }

  const work = document.createElement("canvas");
  work.width = sourceCanvas.width;
  work.height = sourceCanvas.height;
  const wctx = work.getContext("2d");
  if (!wctx) return { empty: true, dataUrl: "", width: 0, height: 0 };

  const processed = wctx.createImageData(sourceCanvas.width, sourceCanvas.height);
  processed.data.set(cleaned.data);
  wctx.putImageData(processed, 0, 0);

  const cropped = document.createElement("canvas");
  cropped.width = cleaned.cropW;
  cropped.height = cleaned.cropH;
  const cctx = cropped.getContext("2d");
  if (!cctx) return { empty: true, dataUrl: "", width: 0, height: 0 };
  cctx.drawImage(
    work,
    cleaned.cropX,
    cleaned.cropY,
    cleaned.cropW,
    cleaned.cropH,
    0,
    0,
    cleaned.cropW,
    cleaned.cropH
  );

  return {
    empty: false,
    dataUrl: cropped.toDataURL("image/png"),
    width: cropped.width,
    height: cropped.height,
  };
}
