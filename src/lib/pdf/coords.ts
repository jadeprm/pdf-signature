import { degrees, type PDFPage, type Rotation } from "pdf-lib";
import type { BoxFraction } from "./types";

export interface PageGeometry {
  cx: number;
  cy: number;
  cw: number;
  ch: number;
  rot: 0 | 90 | 180 | 270;
  /** Displayed (visual) width after rotation */
  vw: number;
  /** Displayed (visual) height after rotation */
  vh: number;
}

export interface PdfDrawRect {
  x: number;
  y: number;
  width: number;
  height: number;
  rotate: Rotation;
}

/**
 * Reads displayed page geometry from a pdf-lib page, preferring CropBox over
 * MediaBox and accounting for clockwise /Rotate (0/90/180/270).
 */
export function pageGeometry(page: PDFPage): PageGeometry {
  const rawCrop =
    typeof page.getCropBox === "function" ? page.getCropBox() : null;
  const media = page.getMediaBox();
  const cb =
    rawCrop && rawCrop.width > 0 && rawCrop.height > 0 ? rawCrop : media;

  const rawAngle =
    typeof page.getRotation === "function"
      ? page.getRotation()?.angle ?? 0
      : 0;
  const normalized = (((Math.round(rawAngle / 90) * 90) % 360) + 360) % 360;
  const rot = (
    normalized === 90 || normalized === 180 || normalized === 270
      ? normalized
      : 0
  ) as 0 | 90 | 180 | 270;

  const swapped = rot === 90 || rot === 270;
  return {
    cx: cb.x || 0,
    cy: cb.y || 0,
    cw: cb.width,
    ch: cb.height,
    rot,
    vw: swapped ? cb.height : cb.width,
    vh: swapped ? cb.width : cb.height,
  };
}

/**
 * Preserves aspect ratio by centering content inside a visual rectangle.
 */
export function fitBox(
  box: { x: number; y: number; width: number; height: number },
  contentWidth: number,
  contentHeight: number
): { x: number; y: number; width: number; height: number } {
  if (!contentWidth || !contentHeight) return box;
  const scale = Math.min(box.width / contentWidth, box.height / contentHeight);
  const width = contentWidth * scale;
  const height = contentHeight * scale;
  return {
    x: box.x + (box.width - width) / 2,
    y: box.y + (box.height - height) / 2,
    width,
    height,
  };
}

/**
 * Converts a displayed top-left fractional box into pdf-lib user space,
 * honoring CropBox origin and 0/90/180/270 /Rotate so images appear upright
 * in the exact rectangle shown on screen.
 */
export function boxToPdf(
  page: PDFPage,
  mark: Pick<BoxFraction, "x" | "y" | "w" | "h">,
  contentSize?: { width: number; height: number }
): PdfDrawRect {
  const { cx, cy, cw, ch, rot, vw, vh } = pageGeometry(page);
  const w = Math.max(0.01, Math.min(1, mark.w)) * vw;
  const h = Math.max(0.01, Math.min(1, mark.h)) * vh;
  const u = Math.max(0, Math.min(1, mark.x)) * vw;
  const v = Math.max(0, Math.min(1, mark.y)) * vh;

  const visual =
    contentSize && contentSize.width > 0 && contentSize.height > 0
      ? fitBox({ x: u, y: v, width: w, height: h }, contentSize.width, contentSize.height)
      : { x: u, y: v, width: w, height: h };

  const rw = visual.width;
  const rh = visual.height;
  const vu = visual.x;
  const vv = visual.y;

  if (rot === 90) {
    return {
      x: cx + vv + rh,
      y: cy + vu,
      width: rw,
      height: rh,
      rotate: degrees(90),
    };
  }
  if (rot === 180) {
    return {
      x: cx + cw - vu,
      y: cy + vv + rh,
      width: rw,
      height: rh,
      rotate: degrees(180),
    };
  }
  if (rot === 270) {
    return {
      x: cx + cw - vv - rh,
      y: cy + ch - vu,
      width: rw,
      height: rh,
      rotate: degrees(270),
    };
  }
  return {
    x: cx + vu,
    y: cy + ch - vv - rh,
    width: rw,
    height: rh,
    rotate: degrees(0),
  };
}

/**
 * Computes fractional box size for a signature/initials image so the box
 * matches the image's natural aspect ratio on the current page.
 */
export function sigBoxSize(
  imageWidth: number | undefined,
  imageHeight: number | undefined,
  pageAspect: number,
  widthFraction: number
): { w: number; h: number } {
  const w = Math.max(0.05, Math.min(0.8, widthFraction));
  const ratio =
    imageWidth && imageHeight && imageHeight > 0
      ? imageWidth / imageHeight
      : 3.2;
  const safePageAspect = pageAspect > 0 ? pageAspect : 0.707;
  const rawH = (w * safePageAspect) / ratio;
  const h = Math.max(0.015, Math.min(0.35, rawH));
  return { w, h };
}

export interface SnapGuide {
  axis: "x" | "y";
  position: number; // 0..1
}

/**
 * Snaps a dragged box to page center or edges/centers of sibling boxes on the
 * same page within a fractional threshold.
 */
export function computeSnap(
  moving: { x: number; y: number; w: number; h: number },
  siblings: Array<{ x: number; y: number; w: number; h: number }>,
  threshold = 0.012
): { x: number; y: number; guides: SnapGuide[] } {
  const xTargets = [0.5];
  const yTargets = [0.5];

  for (const s of siblings) {
    xTargets.push(s.x, s.x + s.w / 2, s.x + s.w);
    yTargets.push(s.y, s.y + s.h / 2, s.y + s.h);
  }

  let bestX = moving.x;
  let bestXDist = threshold;
  let snapXGuide: number | null = null;

  const movingXPoints = [
    { offset: 0, val: moving.x },
    { offset: moving.w / 2, val: moving.x + moving.w / 2 },
    { offset: moving.w, val: moving.x + moving.w },
  ];

  for (const target of xTargets) {
    for (const pt of movingXPoints) {
      const dist = Math.abs(pt.val - target);
      if (dist < bestXDist) {
        bestXDist = dist;
        bestX = target - pt.offset;
        snapXGuide = target;
      }
    }
  }

  let bestY = moving.y;
  let bestYDist = threshold;
  let snapYGuide: number | null = null;

  const movingYPoints = [
    { offset: 0, val: moving.y },
    { offset: moving.h / 2, val: moving.y + moving.h / 2 },
    { offset: moving.h, val: moving.y + moving.h },
  ];

  for (const target of yTargets) {
    for (const pt of movingYPoints) {
      const dist = Math.abs(pt.val - target);
      if (dist < bestYDist) {
        bestYDist = dist;
        bestY = target - pt.offset;
        snapYGuide = target;
      }
    }
  }

  const clampedX = Math.max(0, Math.min(1 - moving.w, bestX));
  const clampedY = Math.max(0, Math.min(1 - moving.h, bestY));
  const guides: SnapGuide[] = [];
  if (snapXGuide !== null) guides.push({ axis: "x", position: snapXGuide });
  if (snapYGuide !== null) guides.push({ axis: "y", position: snapYGuide });

  return { x: clampedX, y: clampedY, guides };
}
