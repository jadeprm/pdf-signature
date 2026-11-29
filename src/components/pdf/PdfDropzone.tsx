"use client";

import * as React from "react";
import { Upload, ShieldCheck, AlertCircle, FileText, Loader2 } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { validatePdfBytes, type PdfValidationErrorCode } from "@/lib/pdf/validate";
import { savePendingPdf } from "@/lib/storage/idb";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const DROPZONE_COPY: Record<
  Locale,
  {
    dropTitle: string;
    dropSubtitle: string;
    dropButton: string;
    dropLimits: string;
    openingEditor: string;
    localOnlyBadge: string;
    errors: Record<PdfValidationErrorCode | "STORAGE", string>;
  }
> = {
  en: {
    dropTitle: "Drop your PDF here, or tap to choose a file",
    dropSubtitle: "PDF files only",
    dropButton: "Choose PDF file",
    dropLimits: "Max 25 MB • Max 200 pages • Original file is never modified",
    openingEditor: "Opening PDF editor...",
    localOnlyBadge: "File never leaves your device",
    errors: {
      NOT_PDF: "This file is not a valid PDF. Please select a .pdf file.",
      FILE_TOO_LARGE: "File exceeds the 25 MB limit. Please compress the file and try again.",
      TOO_MANY_PAGES: "Document exceeds 200 pages. Please split it into smaller files.",
      PDF_ENCRYPTED: "This PDF is password-protected. Please unlock it before signing.",
      CORRUPT_PDF: "Unable to read this PDF. The file may be corrupted — try re-exporting it.",
      STORAGE: "Browser temporary storage is restricted. Please select your PDF directly in the editor.",
    },
  },
  th: {
    dropTitle: "ลากไฟล์ PDF มาวางที่นี่ หรือแตะเพื่อเลือกไฟล์",
    dropSubtitle: "รองรับเฉพาะไฟล์ PDF เท่านั้น",
    dropButton: "เลือกไฟล์ PDF",
    dropLimits: "ขนาดสูงสุด 25 MB • สูงสุด 200 หน้า • ไฟล์ต้นฉบับไม่ถูกแก้ไข",
    openingEditor: "กำลังเปิดเครื่องมือเซ็น PDF...",
    localOnlyBadge: "ไฟล์ไม่ออกจากเครื่องของคุณ",
    errors: {
      NOT_PDF: "ไฟล์นี้ไม่ใช่ไฟล์ PDF ที่ถูกต้อง กรุณาเลือกไฟล์นามสกุล .pdf",
      FILE_TOO_LARGE: "ไฟล์มีขนาดเกิน 25 MB กรุณาลดขนาดไฟล์แล้วลองใหม่อีกครั้ง",
      TOO_MANY_PAGES: "เอกสารมีเกิน 200 หน้า กรุณาแบ่งไฟล์ให้ไม่เกิน 200 หน้า",
      PDF_ENCRYPTED: "ไฟล์ PDF นี้มีการป้องกันด้วยรหัสผ่าน กรุณาปลดล็อกไฟล์ก่อนนำมาเซ็น",
      CORRUPT_PDF: "ไม่สามารถอ่านไฟล์ PDF นี้ได้ ไฟล์อาจเสียหาย กรุณาลองบันทึกไฟล์ใหม่แล้วอัปโหลดอีกครั้ง",
      STORAGE: "เบราว์เซอร์จำกัดการจัดเก็บชั่วคราว กรุณาเลือกไฟล์ใหม่อีกครั้งในหน้าเครื่องมือ",
    },
  },
};

interface PdfDropzoneProps {
  locale: Locale;
  /** "handoff" stores PDF in IndexedDB and performs full page nav to /editor; "inline" invokes onPdfLoaded */
  mode: "handoff" | "inline";
  onPdfLoaded?: (name: string, bytes: Uint8Array) => void;
  className?: string;
}

/**
 * Shared file-intake logic for every PDF drop target: validation, the
 * IndexedDB hand-off, and the full-page navigation to /editor (so no
 * marketing or ad script survives into the signing workspace).
 */
export function usePdfHandoff({
  locale,
  mode,
  onPdfLoaded,
}: {
  locale: Locale;
  mode: "handoff" | "inline";
  onPdfLoaded?: (name: string, bytes: Uint8Array) => void;
}) {
  const copy = DROPZONE_COPY[locale] ?? DROPZONE_COPY.en;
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
          setError(copy.errors.FILE_TOO_LARGE);
          setBusy(false);
          return;
        }
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const validation = await validatePdfBytes(bytes);
        if (!validation.ok) {
          setError(copy.errors[validation.error]);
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
          setError(copy.errors.STORAGE);
          setBusy(false);
          return;
        }

        // Full page navigation so any marketing/ad scripts never persist into /editor
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign(`/editor?lang=${locale}`);
      } catch {
        setError(copy.errors.CORRUPT_PDF);
        setBusy(false);
      }
    },
    [copy.errors, locale, mode, onPdfLoaded]
  );

  const dropHandlers = {
    onDragOver: (e: React.DragEvent<HTMLElement>) => {
      e.preventDefault();
      setDragging(true);
    },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent<HTMLElement>) => {
      e.preventDefault();
      setDragging(false);
      void handleFile(e.dataTransfer.files?.[0]);
    },
  };

  const inputProps = {
    ref: inputRef,
    type: "file" as const,
    accept: "application/pdf,.pdf",
    className: "sr-only",
    "data-testid": "pdf-file-input",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      void handleFile(file);
    },
  };

  return {
    copy,
    dragging,
    busy,
    error,
    dropHandlers,
    inputProps,
    openPicker: () => inputRef.current?.click(),
  };
}

export function PdfDropzone({
  locale,
  mode,
  onPdfLoaded,
  className,
}: PdfDropzoneProps) {
  const { copy, dragging, busy, error, dropHandlers, inputProps, openPicker } =
    usePdfHandoff({ locale, mode, onPdfLoaded });

  return (
    <div className={cn("w-full", className)}>
      <div
        role="region"
        aria-label={copy.dropTitle}
        {...dropHandlers}
        className={cn(
          "relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-white px-6 py-10 text-center transition-all sm:py-14",
          dragging
            ? "border-teal-600 bg-teal-50/60"
            : "border-slate-300 hover:border-teal-500 hover:bg-slate-50/50"
        )}
      >
        <input {...inputProps} />

        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700">
          {busy ? (
            <Loader2 className="h-7 w-7 animate-spin" />
          ) : (
            <FileText className="h-7 w-7" />
          )}
        </div>

        <p className="text-lg font-bold text-slate-900">
          {busy ? copy.openingEditor : copy.dropTitle}
        </p>
        <p className="mt-1 text-sm text-slate-600">{copy.dropSubtitle}</p>

        <div className="mt-5">
          <Button
            type="button"
            size="lg"
            className="min-h-12"
            disabled={busy}
            onClick={openPicker}
            data-testid="choose-pdf-btn"
          >
            <Upload className="h-4 w-4" />
            <span>{copy.dropButton}</span>
          </Button>
        </div>

        <p className="mt-4 text-xs text-slate-500">{copy.dropLimits}</p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{copy.localOnlyBadge}</span>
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
