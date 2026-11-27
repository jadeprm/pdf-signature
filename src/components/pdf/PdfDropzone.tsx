"use client";

import * as React from "react";
import { Upload, ShieldCheck, AlertCircle, FileText, Loader2 } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary } from "@/lib/i18n";
import { validatePdfBytes, type PdfValidationErrorCode } from "@/lib/pdf/validate";
import { savePendingPdf } from "@/lib/storage/idb";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface PdfDropzoneProps {
  locale: Locale;
  /** "handoff" stores PDF in IndexedDB and performs full page nav to /editor; "inline" invokes onPdfLoaded */
  mode: "handoff" | "inline";
  onPdfLoaded?: (name: string, bytes: Uint8Array) => void;
  className?: string;
}

function errorMessageForCode(
  code: PdfValidationErrorCode,
  locale: Locale
): string {
  const dict = getDictionary(locale);
  switch (code) {
    case "NOT_PDF":
      return dict.errors.notPdf;
    case "FILE_TOO_LARGE":
      return dict.errors.fileTooLarge;
    case "TOO_MANY_PAGES":
      return dict.errors.tooManyPages;
    case "PDF_ENCRYPTED":
      return dict.errors.encryptedPdf;
    case "CORRUPT_PDF":
    default:
      return dict.errors.corruptPdf;
  }
}

export function PdfDropzone({
  locale,
  mode,
  onPdfLoaded,
  className,
}: PdfDropzoneProps) {
  const dict = getDictionary(locale);
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleFile = React.useCallback(
    async (file: File | null | undefined) => {
      if (!file) return;
      setError(null);
      setBusy(true);
      try {
        if (file.size > SITE_CONFIG.maxPdfBytes) {
          setError(dict.errors.fileTooLarge);
          setBusy(false);
          return;
        }
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const validation = await validatePdfBytes(bytes);
        if (!validation.ok) {
          setError(errorMessageForCode(validation.error, locale));
          setBusy(false);
          return;
        }

        if (mode === "inline" && onPdfLoaded) {
          onPdfLoaded(file.name, bytes);
          setBusy(false);
          return;
        }

        const saved = await savePendingPdf(file.name, bytes);
        if (!saved) {
          setError(dict.errors.storageUnavailable);
          setBusy(false);
          return;
        }

        // Full page navigation so any marketing/ad scripts never persist into /editor
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(`/editor?lang=${locale}`);
      } catch {
        setError(dict.errors.corruptPdf);
        setBusy(false);
      }
    },
    [dict.errors.corruptPdf, dict.errors.fileTooLarge, dict.errors.storageUnavailable, locale, mode, onPdfLoaded]
  );

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    void handleFile(file);
  };

  return (
    <div className={cn("w-full", className)}>
      <div
        role="region"
        aria-label={dict.signLanding.dropTitle}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-white px-6 py-10 text-center transition-all sm:py-14",
          dragging
            ? "border-teal-600 bg-teal-50/60"
            : "border-slate-300 hover:border-teal-500 hover:bg-slate-50/50"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          data-testid="pdf-file-input"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            void handleFile(file);
          }}
        />

        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
          {busy ? (
            <Loader2 className="h-7 w-7 animate-spin" />
          ) : (
            <FileText className="h-7 w-7" />
          )}
        </div>

        <p className="text-lg font-bold text-slate-900">
          {busy ? dict.signLanding.openingEditor : dict.signLanding.dropTitle}
        </p>
        <p className="mt-1 text-sm text-slate-600">
          {dict.signLanding.dropSubtitle}
        </p>

        <div className="mt-5">
          <Button
            type="button"
            size="lg"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            data-testid="choose-pdf-btn"
          >
            <Upload className="h-4 w-4" />
            <span>{dict.signLanding.dropButton}</span>
          </Button>
        </div>

        <p className="mt-4 text-xs text-slate-500">
          {dict.signLanding.dropLimits}
        </p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{dict.common.localOnlyBadge}</span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
