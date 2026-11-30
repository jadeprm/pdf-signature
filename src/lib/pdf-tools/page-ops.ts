import { PDFDocument, degrees } from "pdf-lib";

/**
 * Page-level PDF tools (merge, split, rotate, organize). Pure pdf-lib, run
 * on-device; page content streams are copied, never re-rendered.
 */

const LOAD = { updateMetadata: false } as const;

export async function mergePdfs(inputs: Uint8Array[]): Promise<Uint8Array> {
  if (inputs.length === 0) throw new Error("NO_INPUT");
  const out = await PDFDocument.create();
  for (const bytes of inputs) {
    const src = await PDFDocument.load(bytes, LOAD);
    const pages = await out.copyPages(src, src.getPageIndices());
    for (const p of pages) out.addPage(p);
  }
  return out.save({ useObjectStreams: true });
}

/**
 * Parses "1-3, 5, 8-" (1-based, inclusive, open end allowed) into 0-based
 * page index groups. Throws RANGE_INVALID on malformed or out-of-range input.
 */
export function parseRanges(spec: string, pageCount: number): number[][] {
  const groups: number[][] = [];
  const parts = spec
    .split(/[,،、，;]/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) throw new Error("RANGE_INVALID");
  for (const part of parts) {
    const m = /^(\d+)\s*(?:[-–—~]\s*(\d*))?$/.exec(part);
    if (!m) throw new Error("RANGE_INVALID");
    const start = Number(m[1]);
    const end = m[2] === undefined ? start : m[2] === "" ? pageCount : Number(m[2]);
    if (start < 1 || end < start || end > pageCount) throw new Error("RANGE_INVALID");
    const group: number[] = [];
    for (let i = start; i <= end; i++) group.push(i - 1);
    groups.push(group);
  }
  return groups;
}

export function everyN(pageCount: number, n: number): number[][] {
  if (!Number.isInteger(n) || n < 1) throw new Error("RANGE_INVALID");
  const groups: number[][] = [];
  for (let i = 0; i < pageCount; i += n) {
    const g: number[] = [];
    for (let j = i; j < Math.min(i + n, pageCount); j++) g.push(j);
    groups.push(g);
  }
  return groups;
}

/** Builds a new PDF from `order` (0-based source indices; repeats allowed). */
export async function extractPages(
  input: Uint8Array,
  order: number[]
): Promise<Uint8Array> {
  const src = await PDFDocument.load(input, LOAD);
  const count = src.getPageCount();
  if (order.length === 0 || order.some((i) => i < 0 || i >= count)) {
    throw new Error("RANGE_INVALID");
  }
  const out = await PDFDocument.create();
  const pages = await out.copyPages(src, order);
  for (const p of pages) out.addPage(p);
  return out.save({ useObjectStreams: true });
}

export async function splitPdf(
  input: Uint8Array,
  groups: number[][]
): Promise<Uint8Array[]> {
  const results: Uint8Array[] = [];
  for (const g of groups) results.push(await extractPages(input, g));
  return results;
}

function normalizeAngle(a: number): number {
  return ((Math.round(a / 90) * 90) % 360 + 360) % 360;
}

/**
 * Adds `delta` (multiple of 90) to each selected page's existing /Rotate.
 * `pages` undefined = all pages.
 */
export async function rotatePages(
  input: Uint8Array,
  delta: number,
  pages?: number[]
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(input, LOAD);
  const targets = new Set(pages ?? doc.getPageIndices());
  doc.getPages().forEach((p, i) => {
    if (!targets.has(i)) return;
    p.setRotation(degrees(normalizeAngle(p.getRotation().angle + delta)));
  });
  return doc.save({ useObjectStreams: true });
}

export type OrganizeItem =
  | { kind: "page"; index: number; rotate?: number }
  | { kind: "blank"; width?: number; height?: number };

/** Reorder / delete (omit) / duplicate / insert blank / per-page rotate. */
export async function organizePdf(
  input: Uint8Array,
  items: OrganizeItem[]
): Promise<Uint8Array> {
  if (items.length === 0) throw new Error("NO_PAGES");
  const src = await PDFDocument.load(input, LOAD);
  const out = await PDFDocument.create();
  const count = src.getPageCount();
  const indices = items.flatMap((it) => (it.kind === "page" ? [it.index] : []));
  if (indices.some((i) => i < 0 || i >= count)) throw new Error("RANGE_INVALID");
  const copied = await out.copyPages(src, indices);
  let c = 0;
  const firstSize = src.getPage(0).getSize();
  for (const it of items) {
    if (it.kind === "page") {
      const page = out.addPage(copied[c++]);
      if (it.rotate) {
        page.setRotation(
          degrees(normalizeAngle(page.getRotation().angle + it.rotate))
        );
      }
    } else {
      out.addPage([it.width ?? firstSize.width, it.height ?? firstSize.height]);
    }
  }
  return out.save({ useObjectStreams: true });
}
