import { PDFDocument } from "pdf-lib";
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
  valueText: string | null;
  valueKey: string | null;
}

/**
 * Rebuilds the final completed PDF server-side from the untouched original
 * in R2, flattens all fields safely (Thai text via pdfkit + TH Sarabun New,
 * signatures/initials from R2 PNGs), and appends the "ประวัติการลงนาม" page.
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

    if (field.kind === "signature" || field.kind === "initials") {
      if (!field.valueKey) continue;
      const pngBytes = await getObjectBytes(field.valueKey);
      const image = await pdf.embedPng(pngBytes);
      const rect = boxToPdf(page, field, {
        width: image.width,
        height: image.height,
      });
      page.drawImage(image, rect);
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
