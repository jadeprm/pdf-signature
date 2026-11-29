"use client";

const SCRIPT_FONT_STACKS: Record<string, string> = {
  hi: '"Noto Sans Devanagari", "Kohinoor Devanagari", sans-serif',
  bn: '"Noto Sans Bengali", "Kohinoor Bangla", sans-serif',
  ur: '"Noto Naskh Arabic", "Noto Nastaliq Urdu", serif',
  "zh-Hans": '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif',
  "zh-Hant": '"PingFang TC", "Microsoft JhengHei", "Noto Sans CJK TC", sans-serif',
  ja: '"Hiragino Sans", "Yu Gothic", "Meiryo", "Noto Sans CJK JP", sans-serif',
  ko: '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans CJK KR", sans-serif',
  th: '"Anuphan", "Sarabun", sans-serif',
};

const RTL_CHAR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF\u0590-\u05FF]/;

export function detectTextDirection(text: string, explicitDir?: "ltr" | "rtl"): "ltr" | "rtl" {
  if (explicitDir) return explicitDir;
  return RTL_CHAR_RE.test(text) ? "rtl" : "ltr";
}

/**
 * Renders text (Thai, Devanagari, Bengali, Urdu RTL, CJK, Latin) onto a 3x
 * transparent PNG via HTML5 Canvas so pdf-lib embeds exact browser-shaped
 * glyphs that match the preview 1:1. Never uses pdf-lib `drawText`.
 */
export async function renderTextToPngBytes(options: {
  text: string;
  widthPt: number;
  heightPt: number;
  locale?: string;
  dir?: "ltr" | "rtl";
  fontFamily?: string;
  color?: string;
  align?: "left" | "center" | "right";
  scale?: number;
}): Promise<Uint8Array> {
  const scale = options.scale ?? 3;
  const pxW = Math.max(24, Math.round(options.widthPt * scale));
  const pxH = Math.max(18, Math.round(options.heightPt * scale));

  if (typeof document !== "undefined" && document.fonts) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font load errors
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = pxW;
  canvas.height = pxH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  ctx.clearRect(0, 0, pxW, pxH);

  const dir = detectTextDirection(options.text, options.dir);
  const localeStack = options.locale ? SCRIPT_FONT_STACKS[options.locale] : undefined;
  const fontFamily =
    options.fontFamily ||
    localeStack ||
    (typeof document !== "undefined"
      ? getComputedStyle(document.documentElement)
          .getPropertyValue("--font-sarabun")
          .trim()
      : "") ||
    "Anuphan, Sarabun, system-ui, sans-serif";

  const lines = options.text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return canvasToPngBytes(canvas);
  }

  const padX = Math.max(4, Math.round(4 * scale));
  const availW = Math.max(10, pxW - padX * 2);
  const availH = Math.max(10, pxH - Math.round(4 * scale));

  // Allow extra vertical room for Devanagari/Bengali top matras and Urdu Nastaliq height
  const heightRatio = dir === "rtl" ? 0.56 : 0.68;
  let fontSize = Math.min(
    Math.round(18 * scale),
    Math.max(Math.round(8 * scale), Math.floor((availH / lines.length) * heightRatio))
  );

  ctx.direction = dir;
  ctx.font = `500 ${fontSize}px ${fontFamily}`;
  for (const line of lines) {
    const measured = ctx.measureText(line).width;
    if (measured > availW && measured > 0) {
      fontSize = Math.max(
        Math.round(6 * scale),
        Math.floor(fontSize * (availW / measured))
      );
      ctx.font = `500 ${fontSize}px ${fontFamily}`;
    }
  }

  ctx.fillStyle = options.color || "#14213d";
  ctx.textBaseline = "middle";
  const effectiveAlign =
    options.align === "center"
      ? "center"
      : options.align === "right" || dir === "rtl"
        ? "right"
        : "left";
  ctx.textAlign = effectiveAlign;

  const lineHeight = fontSize * (dir === "rtl" ? 1.55 : 1.32);
  const totalH = lineHeight * lines.length;
  const startY = (pxH - totalH) / 2 + lineHeight / 2;
  const drawX =
    effectiveAlign === "center"
      ? pxW / 2
      : effectiveAlign === "right"
        ? pxW - padX
        : padX;

  lines.forEach((line, i) => {
    ctx.fillText(line, drawX, startY + i * lineHeight, availW);
  });

  return canvasToPngBytes(canvas);
}

export async function renderCheckboxToPngBytes(options: {
  checked: boolean;
  widthPt: number;
  heightPt: number;
  scale?: number;
}): Promise<Uint8Array> {
  const scale = options.scale ?? 3;
  const size = Math.max(
    24,
    Math.round(Math.min(options.widthPt, options.heightPt) * scale)
  );
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  ctx.clearRect(0, 0, size, size);

  if (options.checked) {
    ctx.strokeStyle = "#14213d";
    ctx.lineWidth = Math.max(3, size * 0.13);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(size * 0.2, size * 0.54);
    ctx.lineTo(size * 0.42, size * 0.76);
    ctx.lineTo(size * 0.82, size * 0.24);
    ctx.stroke();
  }

  return canvasToPngBytes(canvas);
}

export async function canvasToPngBytes(
  canvas: HTMLCanvasElement
): Promise<Uint8Array> {
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error("Failed to encode canvas PNG"));
    }, "image/png");
  });
  return new Uint8Array(await blob.arrayBuffer());
}

export function dataUrlToBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.includes(",") ? dataUrl.split(",")[1] : dataUrl;
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}
