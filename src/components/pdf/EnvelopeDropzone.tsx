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
  "zh-Hans": {
    title: "将您的 PDF 拖放到这里",
    choose: "选择 PDF 文件",
    busy: "正在打开编辑器…",
    note: "选择文件后将立即打开本地签署编辑器。",
    limits: "PDF 最大 25 MB，最多 200 页",
  },
  "zh-Hant": {
    title: "將您的 PDF 拖曳至此",
    choose: "選擇 PDF 檔案",
    busy: "正在開啟編輯器…",
    note: "選擇檔案後將立即開啟本機簽署編輯器。",
    limits: "PDF 上限 25 MB，最多 200 頁",
  },
  ja: {
    title: "ここにPDFをドラッグ＆ドロップ",
    choose: "PDFファイルを選択",
    busy: "エディタを開いています…",
    note: "ファイルを選ぶとすぐに端末内エディタが開きます。",
    limits: "PDF 最大 25 MB・200 ページまで",
  },
  ko: {
    title: "여기에 PDF 파일을 끌어다 놓으세요",
    choose: "PDF 파일 선택",
    busy: "편집기를 여는 중…",
    note: "파일을 선택하면 바로 기기 내 서명 편집기가 열립니다.",
    limits: "PDF 최대 25 MB, 최대 200페이지",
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
