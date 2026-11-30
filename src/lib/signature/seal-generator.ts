/**
 * Personal Name-Seal Generator (Japan 認印, China personal square seal, Korea 도장).
 *
 * IMPORTANT SCOPE & FONT PROVENANCE:
 * - Every generated seal is strictly for personal / informal use and is prominently
 *   labelled "For personal use — not a registered seal" in the UI.
 * - China 篆书 (seal script) is intentionally OUT OF SCOPE. For Chinese square seals,
 *   we use a clean Songti / Noto Serif CJK SC system serif stack (open-licensed Noto Serif
 *   CJK / Source Han Serif SIL OFL 1.1 when installed, or OS Songti/SimSun fallback),
 *   requiring zero multi-MB web-font downloads.
 */

export type NameSealStyle = "jp_round" | "cn_square" | "kr_round";

export interface SealGlyphPlacement {
  char: string;
  /** Normalized 0..1 center X */
  cx: number;
  /** Normalized 0..1 center Y */
  cy: number;
  /** Relative font size as fraction of seal diameter/side */
  fontScale: number;
}

export const SEAL_FONT_STACKS: Record<NameSealStyle, string> = {
  jp_round:
    '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif CJK JP", "MS PMincho", Georgia, serif',
  cn_square:
    '"Songti SC", "STSong", "Noto Serif CJK SC", "SimSun", Georgia, serif',
  kr_round:
    '"AppleMyungjo", "Batang", "Noto Serif CJK KR", "Malgun Gothic", Georgia, serif',
};

/**
 * Pure geometric layout calculator for seal characters (unit-testable without DOM).
 * - `jp_round`: vertical stack centered inside circle (1..4 chars).
 * - `cn_square`: traditional 2x2 grid reading top-right -> bottom-right -> top-left -> bottom-left
 *   (appends "印" automatically in bottom-left when a 3-char name is supplied).
 * - `kr_round`: balanced Hangul stack / grid inside circle (1..4 chars).
 */
export function computeSealGlyphPositions(
  rawName: string,
  style: NameSealStyle
): SealGlyphPlacement[] {
  const chars = Array.from(rawName.trim().replace(/\s+/g, "")).slice(0, 4);
  if (chars.length === 0) return [];

  if (style === "cn_square") {
    const padded = chars.length === 3 ? [...chars, "印"] : chars;
    if (padded.length === 1) {
      return [{ char: padded[0], cx: 0.5, cy: 0.52, fontScale: 0.54 }];
    }
    if (padded.length === 2) {
      // Right-to-left traditional pair
      return [
        { char: padded[0], cx: 0.68, cy: 0.52, fontScale: 0.36 },
        { char: padded[1], cx: 0.32, cy: 0.52, fontScale: 0.36 },
      ];
    }
    // 4 chars in 2x2 traditional reading order: TR, BR, TL, BL
    return [
      { char: padded[0], cx: 0.68, cy: 0.33, fontScale: 0.34 },
      { char: padded[1], cx: 0.68, cy: 0.70, fontScale: 0.34 },
      { char: padded[2], cx: 0.32, cy: 0.33, fontScale: 0.34 },
      { char: padded[3], cx: 0.32, cy: 0.70, fontScale: 0.34 },
    ];
  }

  // jp_round & kr_round: vertical stacking centered inside circle
  const n = chars.length;
  const fontScale = n === 1 ? 0.48 : n === 2 ? 0.34 : n === 3 ? 0.24 : 0.19;
  const span = n === 1 ? 0 : n === 2 ? 0.36 : n === 3 ? 0.48 : 0.56;
  const startY = 0.5 - span / 2;
  const stepY = n > 1 ? span / (n - 1) : 0;

  return chars.map((ch, idx) => ({
    char: ch,
    cx: 0.5,
    cy: startY + idx * stepY + 0.02,
    fontScale,
  }));
}

export interface GenerateSealOptions {
  name: string;
  style: NameSealStyle;
  /** Default vermilion red #c8102e */
  inkColor?: string;
  /** Output canvas size in px (default 360 for crisp 3x PDF embedding) */
  sizePx?: number;
  /** Optional subtle organic ink texture */
  subtleWear?: boolean;
}

/**
 * Renders a crisp transparent PNG data URL for a personal name seal in the browser.
 */
export function generateNameSealPngDataUrl(options: GenerateSealOptions): {
  empty: boolean;
  dataUrl: string;
  width: number;
  height: number;
} {
  const glyphs = computeSealGlyphPositions(options.name, options.style);
  if (glyphs.length === 0) {
    return { empty: true, dataUrl: "", width: 0, height: 0 };
  }

  const size = Math.max(120, Math.min(720, options.sizePx ?? 360));
  const ink = options.inkColor ?? "#c8102e";
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return { empty: true, dataUrl: "", width: 0, height: 0 };
  }

  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = ink;
  ctx.fillStyle = ink;

  const borderW = Math.max(6, Math.round(size * 0.042));
  const pad = Math.round(borderW / 2 + size * 0.04);

  if (options.style === "cn_square") {
    ctx.lineWidth = borderW;
    ctx.lineJoin = "round";
    ctx.strokeRect(pad, pad, size - pad * 2, size - pad * 2);
  } else {
    ctx.lineWidth = borderW;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size / 2 - pad, 0, Math.PI * 2);
    ctx.stroke();
  }

  const fontStack = SEAL_FONT_STACKS[options.style];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  for (const g of glyphs) {
    const px = Math.round(g.fontScale * size);
    ctx.font = `700 ${px}px ${fontStack}`;
    ctx.fillText(g.char, g.cx * size, g.cy * size);
  }

  if (options.subtleWear) {
    // Deterministic lightweight stamp grain (no Math.random so output stays reproducible)
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    for (let i = 0; i < 65; i++) {
      const gx = ((i * 73 + 19) % 100) * (size / 100);
      const gy = ((i * 41 + 37) % 100) * (size / 100);
      const gr = (i % 3) + 1;
      ctx.beginPath();
      ctx.arc(gx, gy, gr, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
  }

  return {
    empty: false,
    dataUrl: canvas.toDataURL("image/png"),
    width: size,
    height: size,
  };
}
