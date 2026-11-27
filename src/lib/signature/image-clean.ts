export interface CleanedPixels {
  data: Uint8ClampedArray;
  width: number;
  height: number;
  empty: boolean;
}

function computeTightPadding(
  inkW: number,
  inkH: number,
  explicitPadding?: number
): number {
  if (typeof explicitPadding === "number") return Math.max(0, explicitPadding);
  return Math.min(4, Math.max(1, Math.round(Math.min(inkW, inkH) * 0.015)));
}

/**
 * Removes near-white background pixels with soft anti-aliased alpha feathering
 * and tightly trims transparent margins down to the visible ink bounding box
 * while preserving the signature's exact aspect ratio.
 */
export function removeNearWhiteAndTrimPixels(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  options: { whiteThreshold?: number; padding?: number } = {}
): CleanedPixels {
  const threshold = options.whiteThreshold ?? 232;
  const softBand = 35;

  const processed = new Uint8ClampedArray(src.length);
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

      const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
      const maxChan = Math.max(r, g, b);
      const minChan = Math.min(r, g, b);
      const saturation = maxChan - minChan;

      let outAlpha = a;
      if (a === 0 || (luminance >= threshold && saturation < 30)) {
        outAlpha = 0;
      } else if (luminance > threshold - softBand && saturation < 40) {
        const ratio = (threshold - luminance) / softBand;
        outAlpha = Math.round(a * Math.max(0, Math.min(1, ratio)));
      }

      processed[idx] = r;
      processed[idx + 1] = g;
      processed[idx + 2] = b;
      processed[idx + 3] = outAlpha;

      if (outAlpha >= 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return {
      data: new Uint8ClampedArray(4),
      width: 1,
      height: 1,
      empty: true,
    };
  }

  const inkW = maxX - minX + 1;
  const inkH = maxY - minY + 1;
  const padding = computeTightPadding(inkW, inkH, options.padding);

  const cropX = Math.max(0, minX - padding);
  const cropY = Math.max(0, minY - padding);
  const cropW = Math.min(width - cropX, inkW + padding * 2);
  const cropH = Math.min(height - cropY, inkH + padding * 2);

  const trimmed = new Uint8ClampedArray(cropW * cropH * 4);
  for (let y = 0; y < cropH; y++) {
    const srcRow = ((cropY + y) * width + cropX) * 4;
    const dstRow = y * cropW * 4;
    trimmed.set(processed.subarray(srcRow, srcRow + cropW * 4), dstRow);
  }

  return {
    data: trimmed,
    width: cropW,
    height: cropH,
    empty: false,
  };
}

/**
 * Browser helper: tightly trims transparent canvas (drawn, typed, or uploaded)
 * so visible ink fills the signature box cleanly while preserving aspect ratio.
 */
export function trimCanvasToPngDataUrl(
  sourceCanvas: HTMLCanvasElement,
  options: { removeWhite?: boolean; targetScale?: number; padding?: number } = {}
): { dataUrl: string; width: number; height: number; empty: boolean } {
  const ctx = sourceCanvas.getContext("2d");
  if (!ctx) {
    return { dataUrl: "", width: 0, height: 0, empty: true };
  }
  const imgData = ctx.getImageData(
    0,
    0,
    sourceCanvas.width,
    sourceCanvas.height
  );

  const cleaned = options.removeWhite
    ? removeNearWhiteAndTrimPixels(imgData.data, imgData.width, imgData.height, {
        padding: options.padding,
      })
    : trimTransparentPixels(
        imgData.data,
        imgData.width,
        imgData.height,
        options.padding
      );

  if (cleaned.empty) {
    return { dataUrl: "", width: 0, height: 0, empty: true };
  }

  const out = document.createElement("canvas");
  out.width = cleaned.width;
  out.height = cleaned.height;
  const outCtx = out.getContext("2d");
  if (!outCtx) return { dataUrl: "", width: 0, height: 0, empty: true };

  const copy = new Uint8ClampedArray(cleaned.data.length);
  copy.set(cleaned.data);
  outCtx.putImageData(new ImageData(copy, cleaned.width, cleaned.height), 0, 0);

  // Upscale cleanly if needed so exported asset is crisp high-DPI while preserving aspect ratio
  const scale = options.targetScale ?? 1;
  if (scale > 1 && out.width * scale <= 2400 && out.height * scale <= 1200) {
    const hi = document.createElement("canvas");
    hi.width = Math.round(out.width * scale);
    hi.height = Math.round(out.height * scale);
    const hiCtx = hi.getContext("2d");
    if (hiCtx) {
      hiCtx.imageSmoothingEnabled = true;
      hiCtx.imageSmoothingQuality = "high";
      hiCtx.drawImage(out, 0, 0, hi.width, hi.height);
      return {
        dataUrl: hi.toDataURL("image/png"),
        width: hi.width,
        height: hi.height,
        empty: false,
      };
    }
  }

  return {
    dataUrl: out.toDataURL("image/png"),
    width: out.width,
    height: out.height,
    empty: false,
  };
}

export function trimTransparentPixels(
  src: Uint8ClampedArray,
  width: number,
  height: number,
  explicitPadding?: number
): CleanedPixels {
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = src[(y * width + x) * 4 + 3];
      if (a >= 20) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return { data: new Uint8ClampedArray(4), width: 1, height: 1, empty: true };
  }

  const inkW = maxX - minX + 1;
  const inkH = maxY - minY + 1;
  const padding = computeTightPadding(inkW, inkH, explicitPadding);

  const cropX = Math.max(0, minX - padding);
  const cropY = Math.max(0, minY - padding);
  const cropW = Math.min(width - cropX, inkW + padding * 2);
  const cropH = Math.min(height - cropY, inkH + padding * 2);

  const trimmed = new Uint8ClampedArray(cropW * cropH * 4);
  for (let y = 0; y < cropH; y++) {
    const srcRow = ((cropY + y) * width + cropX) * 4;
    const dstRow = y * cropW * 4;
    trimmed.set(src.subarray(srcRow, srcRow + cropW * 4), dstRow);
  }

  return { data: trimmed, width: cropW, height: cropH, empty: false };
}
