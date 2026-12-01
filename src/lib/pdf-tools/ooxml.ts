import { buildStoreZip, type ZipEntry } from "./zip";

/**
 * Pure TypeScript, zero-dependency OpenXML (.docx and .xlsx) builders backed by
 * `buildStoreZip`. Extracts readable paragraphs and simple tables from pdf.js
 * positioned text runs on-device. Complex multi-column layouts and embedded
 * graphics have limited fidelity (disclosed in UI).
 */

export interface PositionedTextRun {
  str: string;
  /** Visual X coordinate in points (left -> right) */
  x: number;
  /** Visual Y coordinate in points (top -> bottom) */
  y: number;
  width: number;
  height: number;
}

export interface ExtractedPage {
  pageNumber: number;
  runs: PositionedTextRun[];
}

export interface VisualLine {
  y: number;
  height: number;
  runs: PositionedTextRun[];
}

const enc = new TextEncoder();

const INVALID_XML_CTRL = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

export function xmlEscape(input: string): string {
  return input
    .replace(INVALID_XML_CTRL, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/** Converts 0-based column index to Excel column letters (0 -> A, 25 -> Z, 26 -> AA). */
export function excelColLetter(colIndex: number): string {
  let n = colIndex + 1;
  let s = "";
  while (n > 0) {
    const rem = (n - 1) % 26;
    s = String.fromCharCode(65 + rem) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

/** Clusters positioned runs into top-to-bottom visual lines sorted left-to-right. */
export function groupVisualLines(runs: PositionedTextRun[]): VisualLine[] {
  const clean = runs.filter((r) => r.str.length > 0 && r.str.trim().length > 0);
  if (clean.length === 0) return [];

  const sorted = [...clean].sort((a, b) => a.y - b.y || a.x - b.x);
  const lines: VisualLine[] = [];

  for (const run of sorted) {
    const h = run.height > 0 ? run.height : 12;
    const prev = lines[lines.length - 1];
    const tol = prev ? Math.max(3, Math.min(prev.height, h) * 0.48) : 0;
    if (prev && Math.abs(run.y - prev.y) <= tol) {
      prev.runs.push(run);
      prev.height = Math.max(prev.height, h);
    } else {
      lines.push({ y: run.y, height: h, runs: [run] });
    }
  }

  for (const line of lines) {
    line.runs.sort((a, b) => a.x - b.x);
  }
  return lines;
}

function joinLineText(runs: PositionedTextRun[]): string {
  let out = "";
  for (let i = 0; i < runs.length; i++) {
    const cur = runs[i];
    if (i > 0) {
      const prev = runs[i - 1];
      const gap = cur.x - (prev.x + prev.width);
      const needsSpace =
        gap > Math.max(1.5, prev.height * 0.18) &&
        !out.endsWith(" ") &&
        !cur.str.startsWith(" ");
      if (needsSpace) out += " ";
    }
    out += cur.str;
  }
  return out.replace(/\s+/g, " ").trim();
}

export function extractParagraphsPerPage(pages: ExtractedPage[]): string[][] {
  return pages.map((page) => {
    const lines = groupVisualLines(page.runs);
    if (lines.length === 0) return [];

    const paragraphs: string[] = [];
    let current = joinLineText(lines[0].runs);

    for (let i = 1; i < lines.length; i++) {
      const prev = lines[i - 1];
      const cur = lines[i];
      const text = joinLineText(cur.runs);
      if (!text) continue;

      const dy = cur.y - prev.y;
      const lineStep = Math.max(10, Math.max(prev.height, cur.height));
      if (dy > lineStep * 1.65) {
        if (current) paragraphs.push(current);
        current = text;
      } else {
        current = current ? `${current} ${text}` : text;
      }
    }
    if (current) paragraphs.push(current);
    return paragraphs;
  });
}

export function extractTableRows(page: ExtractedPage): string[][] {
  const lines = groupVisualLines(page.runs);
  return lines
    .map((line) => {
      const cells: string[] = [];
      let curCell = "";
      let prevEnd = -Infinity;
      let prevH = line.height || 12;

      for (const run of line.runs) {
        const gap = run.x - prevEnd;
        const colThreshold = Math.max(12, prevH * 1.4);
        if (prevEnd !== -Infinity && gap > colThreshold) {
          cells.push(curCell.trim());
          curCell = run.str;
        } else {
          if (
            curCell.length > 0 &&
            gap > Math.max(1.5, prevH * 0.18) &&
            !curCell.endsWith(" ") &&
            !run.str.startsWith(" ")
          ) {
            curCell += " ";
          }
          curCell += run.str;
        }
        prevEnd = run.x + Math.max(0, run.width);
        if (run.height > 0) prevH = run.height;
      }
      if (curCell.trim().length > 0) cells.push(curCell.trim());
      return cells;
    })
    .filter((row) => row.length > 0);
}

/** Builds a standards-compliant .docx (WordprocessingML) ZIP archive on-device. */
export function buildDocx(pages: ExtractedPage[]): Uint8Array {
  const paragraphsPerPage = extractParagraphsPerPage(pages);
  const bodyParts: string[] = [];

  paragraphsPerPage.forEach((paras, pageIdx) => {
    if (pageIdx > 0) {
      bodyParts.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    }
    if (paras.length === 0) {
      bodyParts.push("<w:p/>");
    } else {
      for (const p of paras) {
        bodyParts.push(
          `<w:p><w:r><w:t xml:space="preserve">${xmlEscape(p)}</w:t></w:r></w:p>`
        );
      }
    }
  });

  if (bodyParts.length === 0) {
    bodyParts.push("<w:p/>");
  }

  const documentXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
    `<w:body>${bodyParts.join("")}<w:sectPr/></w:body>` +
    "</w:document>";

  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
    "</Types>";

  const rootRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
    "</Relationships>";

  const docRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"/>';

  return buildStoreZip([
    { name: "[Content_Types].xml", bytes: enc.encode(contentTypes) },
    { name: "_rels/.rels", bytes: enc.encode(rootRels) },
    { name: "word/_rels/document.xml.rels", bytes: enc.encode(docRels) },
    { name: "word/document.xml", bytes: enc.encode(documentXml) },
  ]);
}

const PURE_NUMBER_RE = /^-?(?:\d+|\d*\.\d+)$/;

function buildSheetXml(rows: string[][]): string {
  const rowXmls = rows.map((row, rIdx) => {
    const rNum = rIdx + 1;
    const cellsXml = row
      .map((val, cIdx) => {
        const ref = `${excelColLetter(cIdx)}${rNum}`;
        const trimmed = val.trim();
        if (PURE_NUMBER_RE.test(trimmed) && trimmed.length <= 15) {
          return `<c r="${ref}"><v>${trimmed}</v></c>`;
        }
        return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(val)}</t></is></c>`;
      })
      .join("");
    return `<row r="${rNum}">${cellsXml}</row>`;
  });

  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<sheetData>${rowXmls.join("")}</sheetData>` +
    "</worksheet>"
  );
}

/** Builds a standards-compliant .xlsx (SpreadsheetML) workbook with 1 sheet per PDF page. */
export function buildXlsx(pages: ExtractedPage[]): Uint8Array {
  const effectivePages: ExtractedPage[] =
    pages.length > 0 ? pages : [{ pageNumber: 1, runs: [] }];

  const sheetOverrides: string[] = [];
  const sheetEntries: string[] = [];
  const wbRels: string[] = [];
  const zipEntries: ZipEntry[] = [];

  effectivePages.forEach((page, i) => {
    const idx = i + 1;
    const rows = extractTableRows(page);
    const sheetXml = buildSheetXml(rows);
    sheetOverrides.push(
      `<Override PartName="/xl/worksheets/sheet${idx}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
    );
    sheetEntries.push(
      `<sheet name="Page ${page.pageNumber || idx}" sheetId="${idx}" r:id="rId${idx}"/>`
    );
    wbRels.push(
      `<Relationship Id="rId${idx}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${idx}.xml"/>`
    );
    zipEntries.push({
      name: `xl/worksheets/sheet${idx}.xml`,
      bytes: enc.encode(sheetXml),
    });
  });

  const contentTypes =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    sheetOverrides.join("") +
    "</Types>";

  const rootRels =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    "</Relationships>";

  const workbookXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    `<sheets>${sheetEntries.join("")}</sheets>` +
    "</workbook>";

  const workbookRelsXml =
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    wbRels.join("") +
    "</Relationships>";

  return buildStoreZip([
    { name: "[Content_Types].xml", bytes: enc.encode(contentTypes) },
    { name: "_rels/.rels", bytes: enc.encode(rootRels) },
    { name: "xl/workbook.xml", bytes: enc.encode(workbookXml) },
    { name: "xl/_rels/workbook.xml.rels", bytes: enc.encode(workbookRelsXml) },
    ...zipEntries,
  ]);
}

export const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
export const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
