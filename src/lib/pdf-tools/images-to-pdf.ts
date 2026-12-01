import { PDFDocument, degrees } from "pdf-lib";

export type ImagePageSize = "a4" | "letter" | "fit";
export type ImageOrientation = "auto" | "portrait" | "landscape";

export interface ImageToPdfInput {
  bytes: Uint8Array;
  /** Optional explicit MIME; auto-detected from PNG/JPEG magic bytes if omitted */
  mime?: "image/jpeg" | "image/png";
  /** Optional pre-parsed EXIF orientation (1..8); auto-parsed for JPEG if omitted */
  exifOrientation?: number;
}

export interface ImagesToPdfOptions {
  pageSize: ImagePageSize;
  marginPt: number;
  orientation: ImageOrientation;
}

const PAGE_DIMS: Record<"a4" | "letter", [number, number]> = {
  a4: [595.28, 841.89],
  letter: [612, 792],
};

export function detectImageMime(bytes: Uint8Array): "image/jpeg" | "image/png" | null {
  if (bytes.length >= 4 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return "image/png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  return null;
}

/**
 * Reads the EXIF Orientation tag (0x0112) from a JPEG's APP1 segment.
 * Returns 1..8 (defaults to 1 if absent or malformed).
 */
export function parseJpegExifOrientation(bytes: Uint8Array): number {
  if (bytes.length < 12 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return 1;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let offset = 2;

  while (offset + 4 <= bytes.length) {
    const marker = view.getUint16(offset, false);
    offset += 2;
    if (marker === 0xffda || marker === 0xffd9) break; // SOS / EOI
    if ((marker & 0xff00) !== 0xff00) break;

    const segLen = view.getUint16(offset, false);
    if (segLen < 2 || offset + segLen > bytes.length) break;

    if (marker === 0xffe1 && segLen >= 16) {
      // Check "Exif\0\0"
      if (
        bytes[offset + 2] === 0x45 &&
        bytes[offset + 3] === 0x78 &&
        bytes[offset + 4] === 0x69 &&
        bytes[offset + 5] === 0x66 &&
        bytes[offset + 6] === 0x00 &&
        bytes[offset + 7] === 0x00
      ) {
        const tiffStart = offset + 8;
        const little = view.getUint16(tiffStart, false) === 0x4949;
        const ifdOffset = view.getUint32(tiffStart + 4, little);
        const ifdStart = tiffStart + ifdOffset;
        if (ifdStart + 2 <= bytes.length) {
          const entries = view.getUint16(ifdStart, little);
          for (let i = 0; i < entries; i++) {
            const entryOff = ifdStart + 2 + i * 12;
            if (entryOff + 12 > bytes.length) break;
            const tag = view.getUint16(entryOff, little);
            if (tag === 0x0112) {
              const val = view.getUint16(entryOff + 8, little);
              return val >= 1 && val <= 8 ? val : 1;
            }
          }
        }
      }
    }
    offset += segLen;
  }
  return 1;
}

/**
 * Maps EXIF orientation (1..8) to CCW PDF rotation angle (0/90/180/270) and
 * whether visual width/height swap relative to stored pixels.
 * (Mirror flags 2/4/5/7 are normalized to their rotation equivalent.)
 */
function exifRotation(exif: number): { rotateDeg: number; swapped: boolean } {
  switch (exif) {
    case 3:
    case 4:
      return { rotateDeg: 180, swapped: false };
    case 6:
    case 5:
      // EXIF 6 = image stored rotated 90° CCW, needs 90° CW (= -90° / 270° CCW) to display upright
      return { rotateDeg: 270, swapped: true };
    case 8:
    case 7:
      // EXIF 8 = image stored rotated 90° CW, needs 90° CCW to display upright
      return { rotateDeg: 90, swapped: true };
    default:
      return { rotateDeg: 0, swapped: false };
  }
}

/**
 * Converts one or more JPG/PNG images into a single PDF purely via `pdf-lib`.
 * Respects JPEG EXIF orientation, page size (A4 / Letter / Fit), margins, and orientation.
 */
export async function imagesToPdf(
  inputs: ImageToPdfInput[],
  options: ImagesToPdfOptions
): Promise<Uint8Array> {
  if (inputs.length === 0) throw new Error("NO_INPUT");
  const doc = await PDFDocument.create();
  const margin = Math.max(0, Math.min(144, options.marginPt));

  for (const item of inputs) {
    const mime = item.mime ?? detectImageMime(item.bytes);
    if (!mime) throw new Error("NOT_IMAGE");

    const embedded =
      mime === "image/png"
        ? await doc.embedPng(item.bytes)
        : await doc.embedJpg(item.bytes);

    const exif =
      item.exifOrientation ??
      (mime === "image/jpeg" ? parseJpegExifOrientation(item.bytes) : 1);
    const { rotateDeg, swapped } = exifRotation(exif);

    const visW = swapped ? embedded.height : embedded.width;
    const visH = swapped ? embedded.width : embedded.height;

    let pageW: number;
    let pageH: number;
    if (options.pageSize === "fit") {
      // Scale pixel dimensions into PDF points at 72 DPI (clamped nicely if huge)
      const ptScale = Math.min(1, 1440 / Math.max(visW, visH));
      pageW = visW * ptScale + margin * 2;
      pageH = visH * ptScale + margin * 2;
    } else {
      const [shortSide, longSide] = PAGE_DIMS[options.pageSize];
      const wantLandscape =
        options.orientation === "landscape" ||
        (options.orientation === "auto" && visW > visH);
      pageW = wantLandscape ? longSide : shortSide;
      pageH = wantLandscape ? shortSide : longSide;
    }

    const page = doc.addPage([pageW, pageH]);
    const availW = Math.max(10, pageW - margin * 2);
    const availH = Math.max(10, pageH - margin * 2);
    const scale = Math.min(availW / visW, availH / visH);
    const drawVisW = visW * scale;
    const drawVisH = visH * scale;
    const left = (pageW - drawVisW) / 2;
    const bottom = (pageH - drawVisH) / 2;

    // Position the draw origin so the rotated rectangle lands exactly inside [left, bottom, drawVisW, drawVisH]
    const rawW = embedded.width * scale;
    const rawH = embedded.height * scale;

    if (rotateDeg === 0) {
      page.drawImage(embedded, { x: left, y: bottom, width: rawW, height: rawH });
    } else if (rotateDeg === 90) {
      page.drawImage(embedded, {
        x: left + drawVisW,
        y: bottom,
        width: rawW,
        height: rawH,
        rotate: degrees(90),
      });
    } else if (rotateDeg === 180) {
      page.drawImage(embedded, {
        x: left + drawVisW,
        y: bottom + drawVisH,
        width: rawW,
        height: rawH,
        rotate: degrees(180),
      });
    } else {
      // 270° CCW (-90° CW)
      page.drawImage(embedded, {
        x: left,
        y: bottom + drawVisH,
        width: rawW,
        height: rawH,
        rotate: degrees(270),
      });
    }
  }

  return doc.save({ useObjectStreams: false });
}
