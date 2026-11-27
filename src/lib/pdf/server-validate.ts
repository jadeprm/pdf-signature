import { SITE_CONFIG } from "@/config/site";
import {
  looksLikePng,
  readPngDimensions,
  validatePdfBytes,
  type PdfValidationResult,
} from "./validate";
import { sha256Hex } from "@/lib/security/tokens";
import { deleteObjects, getObjectBytes, headObjectSize } from "@/lib/storage/r2";

export type ServerPdfVerifyResult =
  | {
      ok: true;
      pageCount: number;
      sizeBytes: number;
      sha256: string;
    }
  | { ok: false; error: string };

/**
 * Validates an uploaded PDF object in R2 server-side (size, %PDF- magic bytes,
 * pdf-lib parse, page count <= 200). Deletes invalid objects immediately.
 */
export async function verifyUploadedPdfObject(
  key: string
): Promise<ServerPdfVerifyResult> {
  const size = await headObjectSize(key);
  if (size === null) {
    return { ok: false, error: "UPLOAD_NOT_FOUND" };
  }
  if (size > SITE_CONFIG.maxPdfBytes) {
    await deleteObjects([key]);
    return { ok: false, error: "FILE_TOO_LARGE" };
  }

  let bytes: Uint8Array;
  try {
    bytes = await getObjectBytes(key);
  } catch {
    return { ok: false, error: "UPLOAD_UNREADABLE" };
  }

  const res: PdfValidationResult = await validatePdfBytes(bytes);
  if (!res.ok) {
    await deleteObjects([key]);
    return { ok: false, error: res.error };
  }

  return {
    ok: true,
    pageCount: res.pageCount,
    sizeBytes: bytes.byteLength,
    sha256: sha256Hex(bytes),
  };
}

export type ServerPngVerifyResult =
  | { ok: true; width: number; height: number; sizeBytes: number; sha256: string }
  | { ok: false; error: string };

/**
 * Validates a PNG image buffer server-side: magic bytes, size, and dimensions.
 */
export function validateServerPngBytes(
  bytes: Uint8Array
): ServerPngVerifyResult {
  if (!bytes || bytes.byteLength === 0) {
    return { ok: false, error: "EMPTY_PNG" };
  }
  if (bytes.byteLength > SITE_CONFIG.maxSignaturePngBytes) {
    return { ok: false, error: "PNG_TOO_LARGE" };
  }
  if (!looksLikePng(bytes)) {
    return { ok: false, error: "NOT_PNG" };
  }
  const dims = readPngDimensions(bytes);
  if (
    !dims ||
    dims.width > SITE_CONFIG.maxSignatureDimension ||
    dims.height > SITE_CONFIG.maxSignatureDimension
  ) {
    return { ok: false, error: "PNG_DIMENSIONS_INVALID" };
  }
  return {
    ok: true,
    width: dims.width,
    height: dims.height,
    sizeBytes: bytes.byteLength,
    sha256: sha256Hex(bytes),
  };
}
