"use client";

import { PDFDocument } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import { boxToPdf } from "./coords";
import { formatFieldDate } from "./dates";
import {
  dataUrlToBytes,
  renderCheckboxToPngBytes,
  renderTextToPngBytes,
} from "./text-canvas";
import type { PdfField } from "./types";

/**
 * Flattens all placed fields into a fresh copy of the original PDF entirely
 * inside the browser. The original Uint8Array is never mutated.
 *
 * Thai & mixed-script text fields are rendered to 3x transparent PNGs via
 * Canvas so Thai tone marks and vowels shape accurately.
 */
export async function flattenPdfClient(
  originalBytes: Uint8Array,
  fields: PdfField[]
): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(originalBytes.slice(0), {
    ignoreEncryption: false,
  });
  pdf.registerFontkit(fontkit);
  const pages = pdf.getPages();

  for (const field of fields) {
    const pageIndex = Math.max(1, Math.round(field.page)) - 1;
    if (pageIndex < 0 || pageIndex >= pages.length) continue;
    const page = pages[pageIndex];

    if (field.kind === "signature" || field.kind === "initials") {
      if (!field.imageDataUrl) continue;
      const pngBytes = dataUrlToBytes(field.imageDataUrl);
      const image = await pdf.embedPng(pngBytes);
      const rect = boxToPdf(page, field, {
        width: image.width,
        height: image.height,
      });
      page.drawImage(image, rect);
      continue;
    }

    if (field.kind === "checkbox") {
      const checked = field.value !== "false";
      if (!checked) continue;
      const rect = boxToPdf(page, field);
      const pngBytes = await renderCheckboxToPngBytes({
        checked: true,
        widthPt: rect.width,
        heightPt: rect.height,
      });
      const image = await pdf.embedPng(pngBytes);
      const fitted = boxToPdf(page, field, {
        width: image.width,
        height: image.height,
      });
      page.drawImage(image, fitted);
      continue;
    }

    // name, date, text — always render to 3x canvas PNG for consistent Thai + preview fidelity
    const textValue =
      field.kind === "date"
        ? field.value?.trim() || formatFieldDate(field.dateFormat ?? "th")
        : field.value?.trim() || "";
    if (!textValue) continue;

    const rect = boxToPdf(page, field);
    const pngBytes = await renderTextToPngBytes({
      text: textValue,
      widthPt: rect.width,
      heightPt: rect.height,
      align: field.kind === "date" ? "center" : "left",
    });
    const image = await pdf.embedPng(pngBytes);
    page.drawImage(image, rect);
  }

  return pdf.save({ useObjectStreams: false });
}
