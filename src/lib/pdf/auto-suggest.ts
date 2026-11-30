import type { GhostBox } from "./types";

export interface RawPdfTextItem {
  str: string;
  transform: number[];
  width: number;
  height: number;
}

export interface ViewportGeometry {
  width: number;
  height: number;
  /** 6-element PDF.js viewport affine transform [a, b, c, d, e, f] */
  transform: number[];
}

interface ProjectedItem {
  str: string;
  /** Normalized 0..1 screen-space baseline start */
  blX: number;
  blY: number;
  /** Normalized 0..1 screen-space baseline end */
  brX: number;
  brY: number;
  /** Normalized 0..1 screen-space bounding box */
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  /** Unit vector along the text reading direction in screen pixel space */
  dirX: number;
  dirY: number;
  /** Unit vector pointing "above" the baseline in screen pixel space */
  upX: number;
  upY: number;
  /** Screen pixel length & height */
  pxLen: number;
  pxHeight: number;
  isVertical: boolean;
}

const SIGNATURE_LABEL_RE =
  /ลงชื่อ|ลงนาม|ผู้อนุมัติ|ผู้ขออนุญาต|signature(?:\s+of)?|sign\s*here|हस्ताक्षर|স্বাক্ষর|دستخط|签字|签名|簽名|署名|\(\s*서명\s*\)|서명\s*[:：]?/i;
const SEAL_LABEL_RE =
  /\(\s*인\s*\)|직인|盖章|\(\s*公章\s*\)|公章|印章|捺印|押印|印鑑|\(\s*印\s*\)|[（(]印[）)]|\b印$/;
const PLACE_LABEL_RE = /place\s*[:：]|स्थान|স্থান|مقام/i;
const DATE_LABEL_RE = /วันที่|date\s*[:：]|दिनांक|तारीख|তারিখ|تاریخ|日期|日付|날짜/i;
const UNDERLINE_RUN_RE = /[._…\u2026-]{4,}/;
const PAREN_NAME_RE = /\(\s*[.\u2026_…\s]{3,}\s*\)/;

function applyViewport(
  vp: ViewportGeometry,
  x: number,
  y: number
): [number, number] {
  const [a, b, c, d, e, f] = vp.transform;
  return [a * x + c * y + e, b * x + d * y + f];
}

function projectTextItem(
  item: RawPdfTextItem,
  vp: ViewportGeometry
): ProjectedItem | null {
  const str = String(item.str || "").trim();
  if (!str) return null;

  const tr = item.transform?.length >= 6 ? item.transform : [12, 0, 0, 12, 0, 0];
  const [t0, t1, t2, t3, t4, t5] = tr.map((v) => Number(v) || 0);

  const scaleX = Math.hypot(t0, t1) || 12;
  const scaleY = Math.hypot(t2, t3) || scaleX;
  const ux = t0 / scaleX;
  const uy = t1 / scaleX;
  const vx = t2 / scaleY;
  const vy = t3 / scaleY;

  const pdfW = Math.max(8, Number(item.width) || scaleX * Math.max(1, str.length * 0.5));
  const pdfH = Math.max(8, Number(item.height) || scaleY);

  // Project all 4 glyph-box corners through vp.transform (combines /Rotate + CropBox)
  const bl = applyViewport(vp, t4, t5);
  const br = applyViewport(vp, t4 + ux * pdfW, t5 + uy * pdfW);
  const tl = applyViewport(vp, t4 + vx * pdfH, t5 + vy * pdfH);
  const trPt = applyViewport(
    vp,
    t4 + ux * pdfW + vx * pdfH,
    t5 + uy * pdfW + vy * pdfH
  );

  const dx = br[0] - bl[0];
  const dy = br[1] - bl[1];
  const pxLen = Math.hypot(dx, dy) || 1;
  const dirX = dx / pxLen;
  const dirY = dy / pxLen;

  const uxPx = tl[0] - bl[0];
  const uyPx = tl[1] - bl[1];
  const pxHeight = Math.hypot(uxPx, uyPx) || 10;
  const upX = uxPx / pxHeight;
  const upY = uyPx / pxHeight;

  const xs = [bl[0], br[0], tl[0], trPt[0]].map((v) => v / vp.width);
  const ys = [bl[1], br[1], tl[1], trPt[1]].map((v) => v / vp.height);

  return {
    str,
    blX: bl[0] / vp.width,
    blY: bl[1] / vp.height,
    brX: br[0] / vp.width,
    brY: br[1] / vp.height,
    minX: Math.min(...xs),
    minY: Math.min(...ys),
    maxX: Math.max(...xs),
    maxY: Math.max(...ys),
    dirX,
    dirY,
    upX,
    upY,
    pxLen,
    pxHeight,
    isVertical: Math.abs(dirY) > Math.abs(dirX),
  };
}

function clampBox(x: number, y: number, w: number, h: number) {
  const cw = Math.max(0.03, Math.min(0.6, w));
  const ch = Math.max(0.025, Math.min(0.6, h));
  return {
    x: Math.max(0, Math.min(1 - cw, x)),
    y: Math.max(0, Math.min(1 - ch, y)),
    w: cw,
    h: ch,
  };
}

/**
 * Constructs a ghost box anchored along a baseline segment `[startPx, endPx]`
 * sitting just ABOVE the underline (along `upVec`), oriented along the text
 * line so `/Rotate 90` / `180` / `270` lines get properly oriented boxes.
 */
function buildBoxAlongSegment(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  upX: number,
  upY: number,
  isVertical: boolean,
  thicknessFrac: number
): { x: number; y: number; w: number; h: number } {
  const segMinX = Math.min(startX, endX);
  const segMaxX = Math.max(startX, endX);
  const segMinY = Math.min(startY, endY);
  const segMaxY = Math.max(startY, endY);

  if (!isVertical) {
    const w = Math.max(0.14, Math.min(0.32, segMaxX - segMinX));
    const h = thicknessFrac;
    // Sit just above the baseline (upY is negative on upright pages, positive on 180-deg inverted text)
    const y = upY <= 0 ? segMinY - h * 0.92 : segMaxY - h * 0.08;
    return clampBox(segMinX, y, w, h);
  }

  // Vertical text line (e.g. text rotated 90° or 270° in viewport)
  const h = Math.max(0.14, Math.min(0.32, segMaxY - segMinY));
  const w = thicknessFrac;
  // Sit just on the "above baseline" side (upX > 0 or upX < 0)
  const x = upX >= 0 ? segMaxX - w * 0.08 : segMinX - w * 0.92;
  return clampBox(x, segMinY, w, h);
}

/**
 * Pure, rotation- and CropBox-aware auto-suggest engine for PDF text items.
 * - Transforms all item coordinates through `vp.transform` (handles 0/90/180/270 + CropBox).
 * - Anchors signature & date ghosts onto the trailing underline/dotted run (never covering the label).
 * - Detects parenthesized `(........)` name lines below a signature line as `kind: "name"`.
 * - Supports Thai cues: ลงชื่อ, ลงนาม, ผู้อนุมัติ, ผู้ขออนุญาต, วันที่.
 */
export function detectGhostBoxesFromTextItems(
  items: RawPdfTextItem[],
  vp: ViewportGeometry,
  pageNumber: number
): GhostBox[] {
  if (!vp.width || !vp.height) return [];

  const projected: ProjectedItem[] = [];
  for (const item of items) {
    const p = projectTextItem(item, vp);
    if (p) projected.push(p);
  }

  const found: GhostBox[] = [];
  const usedUnderlineIndices = new Set<number>();

  const pushUnique = (
    box: { x: number; y: number; w: number; h: number },
    kind: GhostBox["kind"],
    isVertical: boolean,
    cue: string
  ) => {
    const dup = found.some(
      (g) =>
        g.kind === kind &&
        Math.abs(g.x - box.x) < 0.08 &&
        Math.abs(g.y - box.y) < 0.045
    );
    if (!dup) {
      found.push({
        id: `ghost-${pageNumber}-${found.length}`,
        page: pageNumber,
        ...box,
        kind,
        orientation: isVertical ? "vertical" : "horizontal",
        cue: cue.slice(0, 32),
      });
    }
  };

  /**
   * Finds a trailing underline/dotted run item positioned forward along `label.dir`
   * on the same visual line.
   */
  const findTrailingUnderline = (labelIdx: number): number => {
    const label = projected[labelIdx];
    let bestIdx = -1;
    let bestForward = Infinity;

    for (let j = 0; j < projected.length; j++) {
      if (j === labelIdx || usedUnderlineIndices.has(j)) continue;
      const cand = projected[j];
      if (!UNDERLINE_RUN_RE.test(cand.str)) continue;
      if (cand.isVertical !== label.isVertical) continue;

      // Vector from label baseline end to candidate baseline start (in screen px)
      const vx = (cand.blX - label.brX) * vp.width;
      const vy = (cand.blY - label.brY) * vp.height;

      const forward = vx * label.dirX + vy * label.dirY;
      const perp = Math.abs(vx * label.upX + vy * label.upY);

      if (forward >= -12 && forward < 180 && perp <= Math.max(18, label.pxHeight * 1.4)) {
        if (forward < bestForward) {
          bestForward = forward;
          bestIdx = j;
        }
      }
    }
    return bestIdx;
  };

  // Pass 1: Labels (Signature / Seal / Place / Date) anchored to their trailing underline or seal box
  for (let i = 0; i < projected.length; i++) {
    const item = projected[i];
    const isSealLabel = SEAL_LABEL_RE.test(item.str);
    const isSigLabel = !isSealLabel && SIGNATURE_LABEL_RE.test(item.str);
    const isPlaceLabel = !isSealLabel && !isSigLabel && PLACE_LABEL_RE.test(item.str);
    const isDateLabel =
      !isSealLabel && !isSigLabel && !isPlaceLabel && DATE_LABEL_RE.test(item.str);
    if (!isSealLabel && !isSigLabel && !isPlaceLabel && !isDateLabel) continue;

    const kind: GhostBox["kind"] = isSealLabel
      ? "seal"
      : isSigLabel
        ? "signature"
        : isPlaceLabel
          ? "place"
          : "date";
    const thickness = isSealLabel ? 0.08 : isSigLabel ? 0.062 : 0.036;

    // Special case: compact seal markers like "(인)", "(印)", "(公章)" sit centered over the marker itself
    if (isSealLabel && /^\s*[（(]?\s*(?:인|印|公章)\s*[）)]?\s*$/.test(item.str)) {
      const cx = (item.minX + item.maxX) / 2;
      const cy = (item.minY + item.maxY) / 2;
      const sealW = 0.095;
      const sealH = 0.07;
      const box = clampBox(cx - sealW / 2, cy - sealH / 2, sealW, sealH);
      pushUnique(box, "seal", item.isVertical, item.str);
      continue;
    }

    // Case 1A: Label and underline are inside the SAME text item (e.g. "Signature: ____________")
    const inlineRun = item.str.match(UNDERLINE_RUN_RE);
    if (inlineRun && inlineRun.index !== undefined && inlineRun.index > 0) {
      const startFrac = inlineRun.index / item.str.length;
      const endFrac = (inlineRun.index + inlineRun[0].length) / item.str.length;
      const sx = item.blX + (item.brX - item.blX) * startFrac;
      const sy = item.blY + (item.brY - item.blY) * startFrac;
      const ex = item.blX + (item.brX - item.blX) * endFrac;
      const ey = item.blY + (item.brY - item.blY) * endFrac;
      const box = buildBoxAlongSegment(
        sx,
        sy,
        ex,
        ey,
        item.upX,
        item.upY,
        item.isVertical,
        thickness
      );
      pushUnique(box, kind, item.isVertical, item.str);
      continue;
    }

    // Case 1B: Separate trailing underline item on the same line
    const ulIdx = findTrailingUnderline(i);
    if (ulIdx !== -1) {
      usedUnderlineIndices.add(ulIdx);
      const ul = projected[ulIdx];
      const box = buildBoxAlongSegment(
        ul.blX,
        ul.blY,
        ul.brX,
        ul.brY,
        ul.upX,
        ul.upY,
        ul.isVertical,
        thickness
      );
      pushUnique(box, kind, ul.isVertical, item.str);
      continue;
    }

    // Case 1C: Label without explicit underline — place immediately AFTER the label along dirVec
    const gapFrac = 0.012;
    const defaultSpan = isSealLabel ? 0.1 : isSigLabel ? 0.2 : 0.14;
    const sx = item.brX + item.dirX * gapFrac;
    const sy = item.brY + item.dirY * gapFrac;
    const ex = sx + item.dirX * defaultSpan;
    const ey = sy + item.dirY * defaultSpan;
    const box = buildBoxAlongSegment(
      sx,
      sy,
      ex,
      ey,
      item.upX,
      item.upY,
      item.isVertical,
      thickness
    );
    pushUnique(box, kind, item.isVertical, item.str);
  }

  // Pass 2: Parenthesized name lines "(............)" — typically below a signature line
  for (let i = 0; i < projected.length; i++) {
    if (usedUnderlineIndices.has(i)) continue;
    const item = projected[i];
    if (!PAREN_NAME_RE.test(item.str)) continue;
    usedUnderlineIndices.add(i);

    const box = buildBoxAlongSegment(
      item.blX,
      item.blY,
      item.brX,
      item.brY,
      item.upX,
      item.upY,
      item.isVertical,
      0.038
    );
    pushUnique(box, "name", item.isVertical, item.str);
  }

  return found;
}
