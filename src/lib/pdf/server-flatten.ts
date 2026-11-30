import { PDFDocument, rgb } from "pdf-lib";
import { boxToPdf } from "./coords";
import {
  renderAuditTrailPdf,
  renderCheckmarkSnippetPdf,
  renderThaiTextSnippetPdf,
  type AuditPageRecipient,
} from "./audit-page";
import {
  needsComplexScriptPng,
  renderComplexScriptTextToPng,
} from "./server-text-png";
import { getObjectBytes } from "@/lib/storage/r2";
import { sha256Hex } from "@/lib/security/tokens";

export interface ServerFieldRecord {
  kind: string;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  label?: string | null;
  opacity?: number | null;
  valueText: string | null;
  valueKey: string | null;
}

/**
 * Rebuilds the final completed PDF server-side from the untouched original
 * in R2, flattens all fields safely (complex-script text via Skia/HarfBuzz PNG
 * or Thai pdfkit, signatures/initials/seals from R2 PNGs, thumb print-only boxes),
 * and appends the audit trail page.
 */
export async function flattenAndAppendAuditServer(options: {
  documentId: string;
  title: string;
  ownerEmail: string;
  originalKey: string;
  originalSha256: string;
  fields: ServerFieldRecord[];
  recipients: AuditPageRecipient[];
  completedAt: Date;
}): Promise<{
  finalBytes: Uint8Array;
  finalSha256: string;
  auditBytes: Uint8Array;
}> {
  const originalBytes = await getObjectBytes(options.originalKey);
  const pdf = await PDFDocument.load(originalBytes, {
    ignoreEncryption: false,
  });
  const pages = pdf.getPages();

  for (const field of options.fields) {
    const idx = Math.max(1, Math.round(field.page)) - 1;
    if (idx < 0 || idx >= pages.length) continue;
    const page = pages[idx];

    if (
      field.kind === "signature" ||
      field.kind === "initials" ||
      field.kind === "seal"
    ) {
      if (!field.valueKey) continue;
      const pngBytes = await getObjectBytes(field.valueKey);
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
      // Print-only empty labelled box for physical thumb impression (zero biometric data)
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
      const caption = (field.label || field.valueText || "Thumb Impression").trim();
      if (caption) {
        const labelH = Math.min(18, Math.max(10, rect.height * 0.24));
        const rendered = renderComplexScriptTextToPng({
          lines: [caption],
          widthPt: Math.max(20, rect.width - 6),
          heightPt: labelH,
          align: "center",
          color: "#3a4a68",
        });
        const pngImg = await pdf.embedPng(rendered.pngBytes);
        page.drawImage(pngImg, {
          x: rect.x + 3,
          y: rect.y + 3,
          width: Math.max(20, rect.width - 6),
          height: labelH,
        });
      }
      continue;
    }

    if (field.kind === "checkbox") {
      if (field.valueText === "false" || !field.valueText) continue;
      const rect = boxToPdf(page, field);
      const snippet = await renderCheckmarkSnippetPdf(rect.width, rect.height);
      const [embedded] = await pdf.embedPdf(snippet);
      page.drawPage(embedded, rect);
      continue;
    }

    const text = (field.valueText || "").trim();
    if (!text) continue;
    const rect = boxToPdf(page, field);
    if (needsComplexScriptPng(text)) {
      const rendered = renderComplexScriptTextToPng({
        lines: text.split(/\r?\n/),
        widthPt: rect.width,
        heightPt: rect.height,
        align: field.kind === "date" ? "center" : "left",
      });
      const pngImage = await pdf.embedPng(rendered.pngBytes);
      page.drawImage(pngImage, rect);
      continue;
    }
    const snippet = await renderThaiTextSnippetPdf(
      text.split(/\r?\n/),
      rect.width,
      rect.height,
      field.kind === "date" ? "center" : "left"
    );
    const [embedded] = await pdf.embedPdf(snippet);
    page.drawPage(embedded, rect);
  }

  // Compute hash of the flattened document content before appending audit page
  const preAuditBytes = await pdf.save({ useObjectStreams: false });
  const contentSha256 = sha256Hex(preAuditBytes);

  const auditBytes = await renderAuditTrailPdf({
    documentId: options.documentId,
    title: options.title,
    ownerEmail: options.ownerEmail,
    originalSha256: options.originalSha256,
    finalSha256: contentSha256,
    completedAt: options.completedAt,
    recipients: options.recipients,
  });

  const auditDoc = await PDFDocument.load(auditBytes);
  const copied = await pdf.copyPages(auditDoc, auditDoc.getPageIndices());
  for (const p of copied) {
    pdf.addPage(p);
  }

  const finalBytes = await pdf.save({ useObjectStreams: false });
  const finalSha256 = sha256Hex(finalBytes);

  return {
    finalBytes: new Uint8Array(finalBytes),
    finalSha256,
    auditBytes,
  };
}
