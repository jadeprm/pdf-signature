"use client";

import { AlertCircle, FileUp, Loader2, Upload } from "lucide-react";
import type { Locale } from "@/config/site";
import { cn } from "@/lib/utils";
import { usePdfHandoff } from "./PdfDropzone";

const COPY: Partial<
  Record<
    Locale,
    { title: string; choose: string; busy: string; note: string; limits: string }
  >
> & {
  en: { title: string; choose: string; busy: string; note: string; limits: string };
} = {
  en: {
    title: "Drag and drop your PDF here",
    choose: "Choose PDF file",
    busy: "Opening the editor…",
    note: "The editor opens as soon as you choose a file.",
    limits: "PDF up to 25 MB, 200 pages",
  },
  th: {
    title: "ลากไฟล์ PDF มาวางที่นี่",
    choose: "เลือกไฟล์ PDF",
    busy: "กำลังเปิดหน้าเซ็น…",
    note: "หน้าเซ็นจะเปิดทันทีเมื่อเลือกไฟล์",
    limits: "ไฟล์ PDF ไม่เกิน 25 MB, 200 หน้า",
  },
  hi: {
    title: "अपना पीडीएफ यहाँ छोड़ें",
    choose: "पीडीएफ फ़ाइल चुनें",
    busy: "एडिटर खुल रहा है…",
    note: "फ़ाइल चुनते ही एडिटर तुरंत खुल जाएगा।",
    limits: "पीडीएफ अधिकतम 25 MB, 200 पृष्ठ",
  },
  bn: {
    title: "আপনার পিডিএফ এখানে ছেড়ে দিন",
    choose: "পিডিএফ ফাইল বেছে নিন",
    busy: "এডিটর খোলা হচ্ছে…",
    note: "ফাইল বেছে নিলেই এডিটর সাথে সাথে খুলে যাবে।",
    limits: "পিডিএফ সর্বোচ্চ ২৫ MB, ২০০ পৃষ্ঠা",
  },
  ur: {
    title: "اپنی پی ڈی ایف یہاں چھوڑیں",
    choose: "پی ڈی ایف فائل منتخب کریں",
    busy: "ایڈیٹر کھل رہا ہے…",
    note: "فائل منتخب کرتے ہی ایڈیٹر فوراً کھل جائے گا۔",
    limits: "پی ڈی ایف زیادہ سے زیادہ 25 MB، 200 صفحات",
  },
};

/**
 * The envelope's address window, working as the home page's primary action.
 * Same intake as PdfDropzone (validation + IndexedDB hand-off + full-page
 * navigation to /editor), dressed in the airmail world.
 */
export function EnvelopeDropzone({
  locale,
  className,
}: {
  locale: Locale;
  className?: string;
}) {
  const t = COPY[locale] ?? COPY.en;
  const { dragging, busy, error, dropHandlers, inputProps, openPicker } =
    usePdfHandoff({ locale, mode: "handoff" });

  return (
    <div className={cn("w-full", className)}>
      <div
        role="region"
        aria-label={t.title}
        data-dragging={dragging ? "true" : "false"}
        {...dropHandlers}
        className="envelope-window flex flex-col items-center gap-4 px-5 py-8 text-center sm:px-8 sm:py-10"
      >
        <input {...inputProps} />
        <FileUp className="h-8 w-8 text-avion" aria-hidden="true" />
        <p className="text-lg font-semibold leading-snug text-ink">
          {busy ? t.busy : t.title}
        </p>
        <div className="flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={openPicker}
            disabled={busy}
            data-testid="choose-pdf-btn"
            className="inline-flex min-h-12 items-center gap-2 rounded-md bg-ink px-5 text-base font-semibold text-envelope shadow-[0_1px_2px_rgb(20_33_61/0.25)] transition-colors hover:bg-avion disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Upload className="h-5 w-5" />
            )}
            <span>{t.choose}</span>
          </button>
          <span className="text-sm text-ink-soft">{t.limits}</span>
        </div>
        <p className="text-sm leading-relaxed text-ink-soft">{t.note}</p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2.5 rounded-md border border-stamp/40 bg-white px-4 py-3 text-sm text-stamp-deep"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
