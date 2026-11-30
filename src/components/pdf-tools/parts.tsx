"use client";

import * as React from "react";
import { FileUp, Loader2, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Dictionary } from "@/lib/i18n";
import { renderPdfPageToCanvas } from "@/lib/pdf/pdfjs";
import { looksLikePdf } from "@/lib/pdf/validate";
import { detectImageMime } from "@/lib/pdf-tools/images-to-pdf";
import type { ToolFile } from "@/lib/pdf-tools/handoff";
import { TOOL_MAX_BYTES } from "@/lib/pdf-tools/registry";

export function formatBytes(n: number, locale: string): string {
  const units = ["B", "KB", "MB", "GB"];
  let v = n;
  let u = 0;
  while (v >= 1024 && u < units.length - 1) {
    v /= 1024;
    u++;
  }
  const nf = new Intl.NumberFormat(locale, { maximumFractionDigits: u >= 2 ? 1 : 0 });
  return `${nf.format(v)} ${units[u]}`;
}

export function downloadBytes(
  bytes: Uint8Array,
  filename: string,
  mime = "application/pdf"
) {
  const url = URL.createObjectURL(
    new Blob([bytes as BlobPart], { type: mime })
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export function baseName(name: string): string {
  return name.replace(/\.(pdf|png|jpe?g)$/i, "") || "document";
}

export function PrivacyLine({ text }: { text: string }) {
  return (
    <p className="flex items-center gap-1.5 text-xs text-avion-deep">
      <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden />
      <span>{text}</span>
    </p>
  );
}

/** Inline file picker with drag and drop. Reads files locally only. */
export function ToolFilePicker({
  multi,
  accept = "pdf",
  dict,
  onFiles,
  compact = false,
}: {
  multi: boolean;
  accept?: "pdf" | "images";
  dict: Dictionary["tools"];
  onFiles: (files: ToolFile[]) => void;
  compact?: boolean;
}) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  const handle = async (list: FileList | null | undefined) => {
    if (!list || list.length === 0) return;
    setError(null);
    setBusy(true);
    const picked = Array.from(list).slice(0, multi ? 50 : 1);
    const out: ToolFile[] = [];
    for (const f of picked) {
      if (f.size > TOOL_MAX_BYTES) {
        setError(dict.errorGeneric);
        continue;
      }
      const bytes = new Uint8Array(await f.arrayBuffer());
      if (accept === "images") {
        if (!detectImageMime(bytes)) {
          setError(dict.errorNotImage);
          continue;
        }
      } else if (!looksLikePdf(bytes)) {
        setError(dict.errorNotPdf);
        continue;
      }
      out.push({ name: f.name, bytes });
    }
    setBusy(false);
    if (out.length) onFiles(out);
  };

  const buttonLabel = compact
    ? dict.addMore
    : accept === "images"
      ? dict.chooseImages
      : multi
        ? dict.chooseFiles
        : dict.chooseFile;

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handle(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-[8px] border-2 border-dashed border-air-deep bg-envelope text-center transition-colors",
          compact ? "px-4 py-4" : "px-6 py-12",
          dragging && "border-avion bg-air/50"
        )}
      >
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          data-testid="tool-choose-btn"
          className="inline-flex h-12 items-center gap-2 rounded-[6px] bg-ink px-5 text-sm font-semibold text-envelope hover:bg-avion disabled:opacity-60"
        >
          {busy ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <FileUp className="h-4 w-4" aria-hidden />
          )}
          {buttonLabel}
        </button>
        {!compact && <span className="text-sm text-ink-soft">{dict.dropHere}</span>}
        <input
          ref={inputRef}
          type="file"
          accept={accept === "images" ? "image/jpeg,image/png,.jpg,.jpeg,.png" : "application/pdf,.pdf"}
          multiple={multi}
          className="sr-only"
          data-testid="tool-file-input"
          onChange={(e) => {
            const files = e.target.files;
            void handle(files).finally(() => {
              e.target.value = "";
            });
          }}
        />
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-stamp-deep">
          {error}
        </p>
      )}
    </div>
  );
}

/** Lazily rendered page thumbnail; CSS rotation shows pending /Rotate changes. */
export function PageThumb({
  bytes,
  pageNumber,
  rotate = 0,
  width = 120,
  label,
}: {
  bytes: Uint8Array;
  pageNumber: number;
  rotate?: number;
  width?: number;
  label?: string;
}) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const boxRef = React.useRef<HTMLDivElement>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  React.useEffect(() => {
    if (!visible || !ref.current) return;
    void renderPdfPageToCanvas(bytes, pageNumber, ref.current, width).catch(() => {});
  }, [visible, bytes, pageNumber, width]);

  return (
    <div
      ref={boxRef}
      className="flex items-center justify-center overflow-hidden rounded-[3px] border border-air-deep bg-white"
      style={{ width, height: Math.round(width * 1.414) }}
      aria-label={label}
    >
      <canvas
        ref={ref}
        className="max-h-full max-w-full shadow-xs transition-transform"
        style={{ transform: `rotate(${rotate}deg)` }}
        data-testid="tool-page-thumb"
      />
    </div>
  );
}
