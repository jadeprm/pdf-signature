import { PDFDocument, degrees, type PDFImage } from "pdf-lib";
import { detectImageMime } from "./images-to-pdf";

/**
 * On-device PDF watermark engine.
 *
 * Text watermarks are rasterized to transparent high-DPI PNG by the caller
 * (browser Canvas / `renderTextToPngBytes` or `@napi-rs/canvas` in tests) so
 * Thai, Devanagari, Bengali, Urdu RTL, and CJK scripts render accurately
 * without ever calling pdf-lib `drawText` on non-ASCII strings.
 */

export type WatermarkPosition =
  | "center"
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "tile";

export interface WatermarkOptions {
  /** 0.05..1 (default 0.25) */
  opacity?: number;
  /** Counter-clockwise degrees, -90..90 (default 45) */
  angle?: number;
  position?: WatermarkPosition;
  /** Target stamp width as a fraction of the page's shorter side (default 0.45) */
  scale?: number;
  /** 0-based page indices to stamp; undefined = all pages */
  pages?: number[];
  /** Edge margin in points for corner positions (default 36) */
  marginPt?: number;
}

export interface WatermarkStamp {
  bytes: Uint8Array;
  mime?: "image/png" | "image/jpeg";
}

export type RenderWatermarkTextFn = (
  text: string,
  options: { widthPt: number; heightPt: number; color?: string; locale?: string }
) => Promise<Uint8Array>;

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function drawCenteredRotated(
  page: ReturnType<PDFDocument["getPage"]>,
  img: PDFImage,
  cx: number,
  cy: number,
  w: number,
  h: number,
  angleDeg: number,
  opacity: number
) {
  const rad = (angleDeg * Math.PI) / 180;
  const dx = (w / 2) * Math.cos(rad) - (h / 2) * Math.sin(rad);
  const dy = (w / 2) * Math.sin(rad) + (h / 2) * Math.cos(rad);
  page.drawImage(img, {
    x: cx - dx,
    y: cy - dy,
    width: w,
    height: h,
    rotate: degrees(angleDeg),
    opacity,
  });
}

export async function applyImageWatermark(
  pdfBytes: Uint8Array,
  stamp: WatermarkStamp,
  options: WatermarkOptions = {}
): Promise<Uint8Array> {
  const mime = stamp.mime ?? detectImageMime(stamp.bytes);
  if (!mime) throw new Error("UNSUPPORTED_IMAGE");

  const doc = await PDFDocument.load(pdfBytes, { updateMetadata: false });
  const img =
    mime === "image/png"
      ? await doc.embedPng(stamp.bytes)
      : await doc.embedJpg(stamp.bytes);

  const opacity = clamp(options.opacity ?? 0.25, 0.05, 1);
  const angle = clamp(options.angle ?? 45, -90, 90);
  const position: WatermarkPosition = options.position ?? "center";
  const margin = Math.max(8, options.marginPt ?? 36);
  const defaultScale =
    position === "center" ? 0.55 : position === "tile" ? 0.3 : 0.28;
  const scale = clamp(options.scale ?? defaultScale, 0.1, 0.9);

  const count = doc.getPageCount();
  const targets =
    options.pages && options.pages.length > 0
      ? new Set(options.pages.filter((i) => i >= 0 && i < count))
      : null;

  if (options.pages && options.pages.length > 0 && (!targets || targets.size === 0)) {
    throw new Error("RANGE_INVALID");
  }

  const aspect = img.width > 0 ? img.height / img.width : 1;

  doc.getPages().forEach((page, idx) => {
    if (targets && !targets.has(idx)) return;

    const crop = page.getCropBox();
    const minSide = Math.min(crop.width, crop.height);
    const w = minSide * scale;
    const h = w * aspect;

    if (position === "tile") {
      const cols = 2;
      const rows = 3;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = crop.x + ((c + 0.5) / cols) * crop.width;
          const cy = crop.y + ((r + 0.5) / rows) * crop.height;
          drawCenteredRotated(page, img, cx, cy, w, h, angle, opacity);
        }
      }
      return;
    }

    let cx = crop.x + crop.width / 2;
    let cy = crop.y + crop.height / 2;
    if (position === "top-left") {
      cx = crop.x + margin + w / 2;
      cy = crop.y + crop.height - margin - h / 2;
    } else if (position === "top-right") {
      cx = crop.x + crop.width - margin - w / 2;
      cy = crop.y + crop.height - margin - h / 2;
    } else if (position === "bottom-left") {
      cx = crop.x + margin + w / 2;
      cy = crop.y + margin + h / 2;
    } else if (position === "bottom-right") {
      cx = crop.x + crop.width - margin - w / 2;
      cy = crop.y + margin + h / 2;
    }

    drawCenteredRotated(page, img, cx, cy, w, h, angle, opacity);
  });

  return doc.save({ useObjectStreams: true });
}

export async function applyTextWatermark(
  pdfBytes: Uint8Array,
  text: string,
  renderText: RenderWatermarkTextFn,
  options: WatermarkOptions & { color?: string; locale?: string } = {}
): Promise<Uint8Array> {
  const cleaned = text.trim();
  if (!cleaned) throw new Error("NO_INPUT");
  const pngBytes = await renderText(cleaned, {
    widthPt: 360,
    heightPt: 90,
    color: options.color ?? "#14213d",
    locale: options.locale,
  });
  return applyImageWatermark(pdfBytes, { bytes: pngBytes, mime: "image/png" }, options);
}
