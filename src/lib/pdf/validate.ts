import { SITE_CONFIG } from "@/config/site";

export type PdfValidationErrorCode =
  | "NOT_PDF"
  | "FILE_TOO_LARGE"
  | "TOO_MANY_PAGES"
  | "PDF_ENCRYPTED"
  | "CORRUPT_PDF";

export type PdfValidationResult =
  | { ok: true; pageCount: number; byteLength: number }
  | { ok: false; error: PdfValidationErrorCode };

const PDF_MAGIC = [0x25, 0x50, 0x44, 0x46, 0x2d] as const; // %PDF-
const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

export function looksLikePdf(bytes: Uint8Array | null | undefined): boolean {
  if (!bytes || bytes.length < PDF_MAGIC.length) return false;
  for (let i = 0; i < PDF_MAGIC.length; i++) {
    if (bytes[i] !== PDF_MAGIC[i]) return false;
  }
  return true;
}

export function looksLikePng(bytes: Uint8Array | null | undefined): boolean {
  if (!bytes || bytes.length < PNG_MAGIC.length) return false;
  for (let i = 0; i < PNG_MAGIC.length; i++) {
    if (bytes[i] !== PNG_MAGIC[i]) return false;
  }
  return true;
}

export function readPngDimensions(
  bytes: Uint8Array
): { width: number; height: number } | null {
  if (!looksLikePng(bytes) || bytes.length < 24) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (width <= 0 || height <= 0) return null;
  return { width, height };
}

/**
 * Validates PDF magic bytes, max size, encryption status, and page count.
 * Dynamically imports `pdf-lib` only when called so marketing/landing pages
 * never download pdf-lib until the user actually selects a PDF file.
 */
export async function validatePdfBytes(
  bytes: Uint8Array,
  limits: { maxBytes?: number; maxPages?: number } = {}
): Promise<PdfValidationResult> {
  const maxBytes = limits.maxBytes ?? SITE_CONFIG.maxPdfBytes;
  const maxPages = limits.maxPages ?? SITE_CONFIG.maxPdfPages;

  if (!looksLikePdf(bytes)) {
    return { ok: false, error: "NOT_PDF" };
  }
  if (bytes.byteLength > maxBytes) {
    return { ok: false, error: "FILE_TOO_LARGE" };
  }
  try {
    const { PDFDocument } = await import("pdf-lib");
    const pdf = await PDFDocument.load(bytes, { ignoreEncryption: false });
    const pageCount = pdf.getPageCount();
    if (pageCount < 1) {
      return { ok: false, error: "CORRUPT_PDF" };
    }
    if (pageCount > maxPages) {
      return { ok: false, error: "TOO_MANY_PAGES" };
    }
    return { ok: true, pageCount, byteLength: bytes.byteLength };
  } catch (err) {
    const msg = String(err instanceof Error ? err.message : err);
    if (/encrypt/i.test(msg)) {
      return { ok: false, error: "PDF_ENCRYPTED" };
    }
    return { ok: false, error: "CORRUPT_PDF" };
  }
}
