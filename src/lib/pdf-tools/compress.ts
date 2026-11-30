import {
  PDFArray,
  PDFBool,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFRef,
} from "pdf-lib";

/**
 * On-device PDF compression. Runs in a Web Worker in the browser and in Node
 * for unit tests; image decode/resize/encode is injected through `ImageCodec`
 * so this module never touches DOM or Node-only APIs directly.
 *
 * Strategy: recompress raster images (the bulk of most large PDFs: scans and
 * photos) to JPEG at a target resolution, then save with object streams.
 * Text, vector content, fonts, page boxes, and /Rotate are never modified.
 */

export type CompressLevel = "light" | "balanced" | "strong";

export const COMPRESS_PRESETS: Record<
  CompressLevel,
  { dpi: number; quality: number }
> = {
  light: { dpi: 200, quality: 0.85 },
  balanced: { dpi: 150, quality: 0.72 },
  strong: { dpi: 96, quality: 0.55 },
};

export type CodecSource =
  | { kind: "jpeg"; bytes: Uint8Array }
  | {
      kind: "raw";
      /** 8-bit samples, row-major, `channels` per pixel (1 = gray, 3 = RGB) */
      pixels: Uint8Array;
      width: number;
      height: number;
      channels: 1 | 3;
    };

export interface ImageCodec {
  /** Decode `source`, resize to target size, and encode as baseline RGB JPEG. */
  toJpeg(
    source: CodecSource,
    target: { width: number; height: number; quality: number }
  ): Promise<Uint8Array>;
  /** zlib inflate (FlateDecode). */
  inflate(bytes: Uint8Array): Promise<Uint8Array>;
}

export interface CompressStats {
  originalBytes: number;
  outputBytes: number;
  imagesFound: number;
  imagesRecompressed: number;
  imagesSkipped: number;
  /** true when no saving was possible and the original bytes were returned */
  keptOriginal: boolean;
}

export interface CompressResult {
  bytes: Uint8Array;
  stats: CompressStats;
}

type Progress = (done: number, total: number) => void;

function num(dict: PDFDict, key: string): number | undefined {
  const v = dict.lookup(PDFName.of(key));
  return v instanceof PDFNumber ? v.asNumber() : undefined;
}

function nameOf(v: unknown): string | undefined {
  return v instanceof PDFName ? v.decodeText() : undefined;
}

/** Returns the single filter name, or "" for none, or undefined if a chain. */
function singleFilter(dict: PDFDict): string | undefined {
  const f = dict.lookup(PDFName.of("Filter"));
  if (!f) return "";
  if (f instanceof PDFName) return f.decodeText();
  if (f instanceof PDFArray) {
    if (f.size() === 0) return "";
    if (f.size() === 1) return nameOf(f.lookup(0));
  }
  return undefined;
}

/** Channel count for colour spaces we can safely re-encode as RGB JPEG. */
function channelsFor(
  dict: PDFDict
): { channels: 1 | 3; keepColorSpace: boolean } | null {
  const cs = dict.lookup(PDFName.of("ColorSpace"));
  const name = nameOf(cs);
  if (name === "DeviceRGB") return { channels: 3, keepColorSpace: true };
  if (name === "DeviceGray") return { channels: 1, keepColorSpace: false };
  if (cs instanceof PDFArray && cs.size() === 2 && nameOf(cs.lookup(0)) === "ICCBased") {
    const profile = cs.lookup(1);
    const n =
      profile instanceof PDFRawStream ? num(profile.dict, "N") : undefined;
    if (n === 3) return { channels: 3, keepColorSpace: true };
    if (n === 1) return { channels: 1, keepColorSpace: false };
  }
  return null; // CMYK, Indexed, Lab, Separation, DeviceN, …
}

function hasPredictor(dict: PDFDict): boolean {
  const parms = dict.lookup(PDFName.of("DecodeParms"));
  const d =
    parms instanceof PDFDict
      ? parms
      : parms instanceof PDFArray && parms.size() > 0
        ? parms.lookup(0)
        : undefined;
  if (!(d instanceof PDFDict)) return false;
  const p = num(d, "Predictor");
  return p !== undefined && p > 1;
}

function isImageStream(obj: unknown): obj is PDFRawStream {
  return (
    obj instanceof PDFRawStream &&
    nameOf(obj.dict.lookup(PDFName.of("Subtype"))) === "Image"
  );
}

/** Pixel bound: an image never needs more pixels than the largest page at `dpi`. */
function maxPixelsFor(doc: PDFDocument, dpi: number): number {
  let maxPt = 0;
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    maxPt = Math.max(maxPt, width, height);
  }
  if (maxPt <= 0) maxPt = 842;
  return Math.max(64, Math.ceil((maxPt / 72) * dpi));
}

export function fitWithin(
  width: number,
  height: number,
  maxSide: number
): { width: number; height: number } {
  const longest = Math.max(width, height);
  if (longest <= maxSide) return { width, height };
  const s = maxSide / longest;
  return {
    width: Math.max(1, Math.round(width * s)),
    height: Math.max(1, Math.round(height * s)),
  };
}

export async function compressPdf(
  input: Uint8Array,
  level: CompressLevel,
  codec: ImageCodec,
  onProgress?: Progress
): Promise<CompressResult> {
  const preset = COMPRESS_PRESETS[level];
  const doc = await PDFDocument.load(input, {
    updateMetadata: false,
    ignoreEncryption: false,
  });
  const ctx = doc.context;
  const maxSide = maxPixelsFor(doc, preset.dpi);

  const images: Array<[PDFRef, PDFRawStream]> = [];
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (isImageStream(obj)) images.push([ref, obj]);
  }

  let recompressed = 0;
  let skipped = 0;

  for (let i = 0; i < images.length; i++) {
    const [ref, stream] = images[i];
    onProgress?.(i, images.length);
    const dict = stream.dict;
    try {
      const width = num(dict, "Width");
      const height = num(dict, "Height");
      const bpc = num(dict, "BitsPerComponent");
      const isMask = dict.lookup(PDFName.of("ImageMask"));
      const filter = singleFilter(dict);
      const color = channelsFor(dict);

      if (
        !width ||
        !height ||
        (isMask instanceof PDFBool && isMask.asBoolean()) ||
        dict.lookup(PDFName.of("Decode")) ||
        filter === undefined ||
        !color
      ) {
        skipped++;
        continue;
      }

      const target = { ...fitWithin(width, height, maxSide), quality: preset.quality };
      let source: CodecSource | null = null;

      if (filter === "DCTDecode") {
        // Re-encode JPEG only when it can shrink: oversized or high-quality.
        source = { kind: "jpeg", bytes: stream.contents };
      } else if ((filter === "FlateDecode" || filter === "") && bpc === 8) {
        if (hasPredictor(dict)) {
          skipped++;
          continue;
        }
        const raw =
          filter === "FlateDecode"
            ? await codec.inflate(stream.contents)
            : stream.contents;
        if (raw.byteLength < width * height * color.channels) {
          skipped++;
          continue;
        }
        source = {
          kind: "raw",
          pixels: raw,
          width,
          height,
          channels: color.channels,
        };
      }

      if (!source) {
        skipped++;
        continue;
      }

      const jpeg = await codec.toJpeg(source, target);
      if (jpeg.byteLength >= stream.contents.byteLength) {
        skipped++;
        continue;
      }

      const next = dict.clone(ctx);
      next.set(PDFName.of("Width"), PDFNumber.of(target.width));
      next.set(PDFName.of("Height"), PDFNumber.of(target.height));
      next.set(PDFName.of("BitsPerComponent"), PDFNumber.of(8));
      next.set(PDFName.of("Filter"), PDFName.of("DCTDecode"));
      next.delete(PDFName.of("DecodeParms"));
      next.set(PDFName.of("Length"), PDFNumber.of(jpeg.byteLength));
      if (!color.keepColorSpace) {
        next.set(PDFName.of("ColorSpace"), PDFName.of("DeviceRGB"));
      }
      ctx.assign(ref, PDFRawStream.of(next, jpeg));
      recompressed++;
    } catch {
      skipped++;
    }
  }
  onProgress?.(images.length, images.length);

  // Page thumbnails (/Thumb) are optional and regenerated by viewers.
  for (const page of doc.getPages()) {
    page.node.delete(PDFName.of("Thumb"));
  }

  const out = await doc.save({ useObjectStreams: true, addDefaultPage: false });
  const keptOriginal = out.byteLength >= input.byteLength;
  const bytes = keptOriginal ? input : out;

  return {
    bytes,
    stats: {
      originalBytes: input.byteLength,
      outputBytes: bytes.byteLength,
      imagesFound: images.length,
      imagesRecompressed: keptOriginal ? 0 : recompressed,
      imagesSkipped: skipped,
      keptOriginal,
    },
  };
}
