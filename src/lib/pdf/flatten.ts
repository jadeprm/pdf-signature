"use client";

import { PDFDocument, rgb } from "pdf-lib";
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
 * Complex-script text fields (Thai, Devanagari, Bengali, Urdu RTL, CJK) are
 * rendered to 3x transparent PNGs via Canvas so diacritics & shaping stay accurate.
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

    if (
      field.kind === "signature" ||
      field.kind === "initials" ||
      field.kind === "seal"
    ) {
      if (!field.imageDataUrl) continue;
      const pngBytes = dataUrlToBytes(field.imageDataUrl);
      const image = await pdf.embedPng(pngBytes);
      const rect = boxToPdf(page, field, {
        width: image.width,
        height: image.height,
      });
      const opacity =
        field.kind === "seal"
          ? Math.max(0.2, Math.min(1, field.opacity ?? 0.9))
          : 1;
      page.drawImage(image, { ...rect, opacity });
      continue;
    }

    if (field.kind === "thumb") {
      // Empty labelled box for physical thumb impression after printing (no biometric capture)
      const rect = boxToPdf(page, field);
      page.drawRectangle({
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        borderColor: rgb(0.08, 0.13, 0.24),
        borderWidth: 1,
        borderDashArray: [3, 2],
      });
      const caption = (field.label || field.value || "Thumb Impression").trim();
      if (caption) {
        const labelH = Math.min(18, Math.max(10, rect.height * 0.24));
        const pngBytes = await renderTextToPngBytes({
          text: caption,
          widthPt: Math.max(20, rect.width - 6),
          heightPt: labelH,
          align: "center",
          color: "#3a4a68",
        });
        const image = await pdf.embedPng(pngBytes);
        page.drawImage(image, {
          x: rect.x + 3,
          y: rect.y + 3,
          width: Math.max(20, rect.width - 6),
          height: labelH,
        });
      }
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

    // name, date, text, place — always render to 3x canvas PNG for consistent complex-script fidelity
    const textValue =
      field.kind === "date"
        ? field.value?.trim() ||
          formatFieldDate(field.dateFormat ?? "th", new Date(), { numerals: field.numeralSystem })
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
