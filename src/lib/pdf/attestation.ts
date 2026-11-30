import { PDFDocument, rgb, degrees } from "pdf-lib";
import { formatFieldDate } from "./dates";
import { dataUrlToBytes, renderTextToPngBytes } from "./text-canvas";
import type { NumeralSystem } from "./types";

export type AttestationPreset = "india" | "pakistan" | "bangladesh";

export interface MaskRect {
  id: string;
  /** 0..1 normalized coordinates on page 1 */
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AttestationOptions {
  preset: AttestationPreset;
  /** Source bytes: either a PDF or a JPEG/PNG image */
  sourceBytes: Uint8Array;
  sourceMime: "application/pdf" | "image/png" | "image/jpeg";
  /** Permanent blackout rectangles (e.g. Aadhaar first 8 digits masking) */
  maskRects?: MaskRect[];
  /** Optional transparent PNG data URL of signature */
  signatureDataUrl?: string;
  /** Optional transparent PNG data URL of seal */
  sealDataUrl?: string;
  name?: string;
  designation?: string;
  place?: string;
  /** Optional purpose watermark for India self-attest ("For [purpose] only") */
  purpose?: string;
  /** Optional custom date string; auto-formatted per preset if omitted */
  dateText?: string;
  /** Include secondary calendar date (approximate Hijri for PK, Bangla Bangabda for BD) */
  includeSecondaryCalendar?: boolean;
  /** Use native digits (Bengali digits for BD, Devanagari for IN, Eastern Arabic for PK) */
  numeralSystem?: NumeralSystem;
  /** Reference date for deterministic testing */
  now?: Date;
}

export interface AttestationPresetMeta {
  id: AttestationPreset;
  heading: string;
  stampTitle: string;
  defaultDateFormat: "dmy_slash" | "dmy_dash";
  secondaryLabel: string | null;
  supportsAadhaarMask: boolean;
  supportsPurposeWatermark: boolean;
  supportsDesignationAndSeal: boolean;
}

export const ATTESTATION_PRESETS: Record<AttestationPreset, AttestationPresetMeta> = {
  india: {
    id: "india",
    heading: "Self-Attest a Copy (India)",
    stampTitle: "Self-attested",
    defaultDateFormat: "dmy_slash",
    secondaryLabel: null,
    supportsAadhaarMask: true,
    supportsPurposeWatermark: true,
    supportsDesignationAndSeal: false,
  },
  pakistan: {
    id: "pakistan",
    heading: "CNIC / Copy Attestation (Pakistan)",
    stampTitle: "Attested / تصدیق شدہ",
    defaultDateFormat: "dmy_dash",
    secondaryLabel: "Include approximate Hijri date (local moon-sighting may differ ±1 day)",
    supportsAadhaarMask: false,
    supportsPurposeWatermark: false,
    supportsDesignationAndSeal: true,
  },
  bangladesh: {
    id: "bangladesh",
    heading: "NID / Certificate Attestation — সত্যায়িত (Bangladesh)",
    stampTitle: "সত্যায়িত",
    defaultDateFormat: "dmy_dash",
    secondaryLabel: "Include Bangla calendar date (Bangabda) with Bengali digits",
    supportsAadhaarMask: false,
    supportsPurposeWatermark: false,
    supportsDesignationAndSeal: true,
  },
};

/**
 * Pure helper to build the attestation text lines for a preset (testable without DOM).
 */
export function buildAttestationLines(
  opts: Pick<
    AttestationOptions,
    | "preset"
    | "name"
    | "designation"
    | "place"
    | "dateText"
    | "includeSecondaryCalendar"
    | "numeralSystem"
    | "now"
  >
): string[] {
  const now = opts.now ?? new Date();
  const numSys = opts.numeralSystem ?? (opts.preset === "bangladesh" ? "beng" : "latin");

  if (opts.preset === "india") {
    const dateVal =
      opts.dateText?.trim() || formatFieldDate("dmy_slash", now, { numerals: numSys });
    const lines = ["Self-attested"];
    if (opts.name?.trim()) lines.push(`Name: ${opts.name.trim()}`);
    lines.push(`Date: ${dateVal}`);
    if (opts.place?.trim()) lines.push(`Place: ${opts.place.trim()}`);
    return lines;
  }

  if (opts.preset === "pakistan") {
    const greg =
      opts.dateText?.trim() || formatFieldDate("dmy_dash", now, { numerals: "latin" });
    const lines = ["Attested / تصدیق شدہ"];
    if (opts.name?.trim()) lines.push(`Name / نام: ${opts.name.trim()}`);
    if (opts.designation?.trim()) {
      lines.push(`Designation / عہدہ: ${opts.designation.trim()}`);
    }
    lines.push(`Date / تاریخ: ${greg}`);
    if (opts.includeSecondaryCalendar) {
      const hijri = formatFieldDate("hijri_umalqura", now, {
        numerals: opts.numeralSystem ?? "arabext",
        localeTag: "ur-PK",
      });
      lines.push(`Hijri (approx.): ${hijri}`);
    }
    return lines;
  }

  // Bangladesh ("সত্যায়িত")
  const greg =
    opts.dateText?.trim() || formatFieldDate("dmy_dash", now, { numerals: numSys });
  const lines = ["সত্যায়িত"];
  if (opts.name?.trim()) lines.push(`নাম: ${opts.name.trim()}`);
  if (opts.designation?.trim()) lines.push(`পদবি: ${opts.designation.trim()}`);
  lines.push(`তারিখ: ${greg}`);
  if (opts.includeSecondaryCalendar) {
    const bangla = formatFieldDate("bangla", now, { numerals: "beng" });
    lines.push(`বঙ্গাব্দ: ${bangla}`);
  }
  return lines;
}

/**
 * Wraps an uploaded image (JPEG or PNG) into a clean A4 PDF page entirely on-device.
 */
export async function imageBytesToA4PdfBytes(
  imageBytes: Uint8Array,
  mime: "image/png" | "image/jpeg"
): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const page = pdf.addPage([595.28, 841.89]); // A4 portrait
  const embedded =
    mime === "image/png"
      ? await pdf.embedPng(imageBytes)
      : await pdf.embedJpg(imageBytes);

  const marginX = 42;
  const topMargin = 42;
  const maxW = page.getWidth() - marginX * 2;
  const maxH = page.getHeight() * 0.56; // leave lower area clear for attestation block

  const scale = Math.min(maxW / embedded.width, maxH / embedded.height, 1);
  const drawW = embedded.width * scale;
  const drawH = embedded.height * scale;
  const drawX = (page.getWidth() - drawW) / 2;
  const drawY = page.getHeight() - topMargin - drawH;

  page.drawImage(embedded, {
    x: drawX,
    y: drawY,
    width: drawW,
    height: drawH,
  });

  return pdf.save({ useObjectStreams: false });
}

/**
 * Flattens permanent masks (e.g. Aadhaar redaction boxes), purpose watermark,
 * signature, optional seal, and attestation block into a fresh PDF entirely in memory.
 */
export async function flattenAttestedPdfClient(
  options: AttestationOptions
): Promise<Uint8Array> {
  const basePdfBytes =
    options.sourceMime === "application/pdf"
      ? options.sourceBytes.slice(0)
      : await imageBytesToA4PdfBytes(options.sourceBytes, options.sourceMime);

  const pdf = await PDFDocument.load(basePdfBytes, { ignoreEncryption: false });
  const pages = pdf.getPages();
  const page = pages[0];
  if (!page) {
    throw new Error("EMPTY_PDF");
  }

  const pageW = page.getWidth();
  const pageH = page.getHeight();

  // 1. Permanent opaque blackout masks (e.g. Aadhaar masking — user-selected regions)
  for (const m of options.maskRects ?? []) {
    const x = Math.max(0, Math.min(1, m.x)) * pageW;
    const w = Math.max(0.005, Math.min(1 - m.x, m.w)) * pageW;
    const h = Math.max(0.005, Math.min(1 - m.y, m.h)) * pageH;
    const y = pageH - (Math.max(0, Math.min(1, m.y)) * pageH + h);
    page.drawRectangle({
      x,
      y,
      width: w,
      height: h,
      color: rgb(0, 0, 0),
      opacity: 1,
    });
  }

  // 2. Optional "For [purpose] only" watermark (India self-attest)
  const purpose = options.purpose?.trim();
  if (options.preset === "india" && purpose) {
    const wmText = `For ${purpose} only`;
    const wmPng = await renderTextToPngBytes({
      text: wmText,
      widthPt: Math.min(380, pageW * 0.72),
      heightPt: 34,
      align: "center",
      color: "#1d3f8f",
    });
    const wmImg = await pdf.embedPng(wmPng);
    page.drawImage(wmImg, {
      x: pageW * 0.18,
      y: pageH * 0.42,
      width: Math.min(380, pageW * 0.72),
      height: 34,
      opacity: 0.24,
      rotate: degrees(22),
    });
  }

  // 3. Attestation footer block at lower section of page 1
  const blockX = 42;
  const blockY = 44;
  const blockW = pageW - 84;
  const blockH = 175;

  page.drawRectangle({
    x: blockX,
    y: blockY,
    width: blockW,
    height: blockH,
    borderColor: rgb(0.08, 0.13, 0.24),
    borderWidth: 0.85,
    color: rgb(1, 1, 1),
    opacity: 0.94,
  });

  // Signature inside attestation block (top-left)
  if (options.signatureDataUrl) {
    const sigImg = await pdf.embedPng(dataUrlToBytes(options.signatureDataUrl));
    const maxSigW = 160;
    const maxSigH = 52;
    const s = Math.min(maxSigW / sigImg.width, maxSigH / sigImg.height, 1);
    page.drawImage(sigImg, {
      x: blockX + 14,
      y: blockY + blockH - 60,
      width: sigImg.width * s,
      height: sigImg.height * s,
    });
  }

  // Seal box on the right for Pakistan / Bangladesh (or if seal provided)
  const meta = ATTESTATION_PRESETS[options.preset];
  if (meta.supportsDesignationAndSeal || options.sealDataUrl) {
    const sealBoxW = 110;
    const sealBoxH = 96;
    const sealX = blockX + blockW - sealBoxW - 14;
    const sealY = blockY + (blockH - sealBoxH) / 2;

    if (options.sealDataUrl) {
      const sealImg = await pdf.embedPng(dataUrlToBytes(options.sealDataUrl));
      const sc = Math.min(sealBoxW / sealImg.width, sealBoxH / sealImg.height, 1);
      page.drawImage(sealImg, {
        x: sealX + (sealBoxW - sealImg.width * sc) / 2,
        y: sealY + (sealBoxH - sealImg.height * sc) / 2,
        width: sealImg.width * sc,
        height: sealImg.height * sc,
        opacity: 0.9,
      });
    } else {
      page.drawRectangle({
        x: sealX,
        y: sealY,
        width: sealBoxW,
        height: sealBoxH,
        borderColor: rgb(0.45, 0.53, 0.66),
        borderWidth: 0.8,
        borderDashArray: [3, 2],
      });
      const sealLabel =
        options.preset === "pakistan"
          ? "Seal / مہر"
          : options.preset === "bangladesh"
            ? "সিল (Seal)"
            : "Seal";
      const lblPng = await renderTextToPngBytes({
        text: sealLabel,
        widthPt: sealBoxW - 8,
        heightPt: 18,
        align: "center",
        color: "#3a4a68",
      });
      const lblImg = await pdf.embedPng(lblPng);
      page.drawImage(lblImg, {
        x: sealX + 4,
        y: sealY + 8,
        width: sealBoxW - 8,
        height: 18,
      });
    }
  }

  // Text lines via complex-script canvas PNG
  const lines = buildAttestationLines(options);
  const textW = meta.supportsDesignationAndSeal ? blockW - 156 : blockW - 28;
  const lineH = 20;
  let cursorY = blockY + blockH - 82;
  for (const line of lines) {
    if (cursorY < blockY + 8) break;
    const png = await renderTextToPngBytes({
      text: line,
      widthPt: textW,
      heightPt: lineH,
      align: "left",
      color: "#14213d",
    });
    const img = await pdf.embedPng(png);
    page.drawImage(img, {
      x: blockX + 14,
      y: cursorY,
      width: textW,
      height: lineH,
    });
    cursorY -= lineH + 2;
  }

  return pdf.save({ useObjectStreams: false });
}
