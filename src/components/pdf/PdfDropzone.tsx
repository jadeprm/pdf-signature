"use client";

import * as React from "react";
import { Upload, ShieldCheck, AlertCircle, FileText, Loader2 } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { validatePdfBytes, type PdfValidationErrorCode } from "@/lib/pdf/validate";
import { savePendingPdf } from "@/lib/storage/idb";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const DROPZONE_COPY: Partial<
  Record<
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
  >
> & {
  en: {
    dropTitle: string;
    dropSubtitle: string;
    dropButton: string;
    dropLimits: string;
    openingEditor: string;
    localOnlyBadge: string;
    errors: Record<PdfValidationErrorCode | "STORAGE", string>;
  };
} = {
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
  hi: {
    dropTitle: "अपना पीडीएफ यहाँ छोड़ें, या फ़ाइल चुनने के लिए टैप करें",
    dropSubtitle: "केवल पीडीएफ फ़ाइलें",
    dropButton: "पीडीएफ फ़ाइल चुनें",
    dropLimits: "अधिकतम 25 MB • अधिकतम 200 पृष्ठ • मूल फ़ाइल नहीं बदलती",
    openingEditor: "पीडीएफ एडिटर खुल रहा है...",
    localOnlyBadge: "फ़ाइल आपके डिवाइस से बाहर नहीं जाती",
    errors: {
      NOT_PDF: "यह मान्य पीडीएफ फ़ाइल नहीं है। कृपया .pdf फ़ाइल चुनें।",
      FILE_TOO_LARGE: "फ़ाइल 25 MB की सीमा से बड़ी है।",
      TOO_MANY_PAGES: "दस्तावेज़ 200 पृष्ठों से अधिक है।",
      PDF_ENCRYPTED: "यह पीडीएफ पासवर्ड से सुरक्षित है।",
      CORRUPT_PDF: "इस पीडीएफ को पढ़ा नहीं जा सका।",
      STORAGE: "ब्राउज़र का अस्थायी संग्रहण सीमित है।",
    },
  },
  bn: {
    dropTitle: "আপনার পিডিএফ এখানে ছেড়ে দিন, অথবা ফাইল বেছে নিতে ট্যাপ করুন",
    dropSubtitle: "শুধুমাত্র পিডিএফ ফাইল",
    dropButton: "পিডিএফ ফাইল বেছে নিন",
    dropLimits: "সর্বোচ্চ ২৫ MB • সর্বোচ্চ ২০০ পৃষ্ঠা • মূল ফাইল পরিবর্তিত হয় না",
    openingEditor: "পিডিএফ এডিটর খোলা হচ্ছে...",
    localOnlyBadge: "ফাইল আপনার ডিভাইস থেকে বাইরে যায় না",
    errors: {
      NOT_PDF: "এটি বৈধ পিডিএফ ফাইল নয়। অনুগ্রহ করে .pdf ফাইল নির্বাচন করুন।",
      FILE_TOO_LARGE: "ফাইলটি ২৫ MB সীমার বেশি।",
      TOO_MANY_PAGES: "নথিটিতে ২০০টির বেশি পৃষ্ঠা আছে।",
      PDF_ENCRYPTED: "এই পিডিএফটি পাসওয়ার্ড-সুরক্ষিত।",
      CORRUPT_PDF: "এই পিডিএফটি পড়া যাচ্ছে না।",
      STORAGE: "ব্রাউজারের অস্থায়ী স্টোরেজ সীমিত।",
    },
  },
  ur: {
    dropTitle: "اپنی پی ڈی ایف یہاں چھوڑیں، یا فائل منتخب کرنے کے لیے ٹیپ کریں",
    dropSubtitle: "صرف پی ڈی ایف فائلیں",
    dropButton: "پی ڈی ایف فائل منتخب کریں",
    dropLimits: "زیادہ سے زیادہ 25 MB • زیادہ سے زیادہ 200 صفحات • اصل فائل محفوظ رہتی ہے",
    openingEditor: "پی ڈی ایف ایڈیٹر کھل رہا ہے...",
    localOnlyBadge: "فائل آپ کے آلے سے باہر نہیں جاتی",
    errors: {
      NOT_PDF: "یہ درست پی ڈی ایف فائل نہیں ہے۔ براہ کرم .pdf فائل منتخب کریں۔",
      FILE_TOO_LARGE: "فائل 25 MB کی حد سے زیادہ ہے۔",
      TOO_MANY_PAGES: "دستاویز میں 200 سے زیادہ صفحات ہیں۔",
      PDF_ENCRYPTED: "یہ پی ڈی ایف پاس ورڈ سے محفوظ ہے۔",
      CORRUPT_PDF: "یہ پی ڈی ایف پڑھی نہیں جا سکی۔",
      STORAGE: "براؤزر کا عارضی اسٹوریج محدود ہے۔",
    },
  },
  "zh-Hans": {
    dropTitle: "将 PDF 拖放至此，或点击选择文件",
    dropSubtitle: "仅支持 PDF 文件",
    dropButton: "选择 PDF 文件",
    dropLimits: "最大 25 MB • 最多 200 页 • 绝不修改原始文件",
    openingEditor: "正在打开 PDF 编辑器…",
    localOnlyBadge: "文件绝不离开您的设备",
    errors: {
      NOT_PDF: "该文件不是有效的 PDF，请选择 .pdf 文件。",
      FILE_TOO_LARGE: "文件大小超过 25 MB 限制。",
      TOO_MANY_PAGES: "文档页数超过 200 页。",
      PDF_ENCRYPTED: "该 PDF 已加密，请先解除密码保护。",
      CORRUPT_PDF: "无法读取此 PDF，文件可能已损坏。",
      STORAGE: "浏览器临时存储受限，请在编辑器中重新选择文件。",
    },
  },
  "zh-Hant": {
    dropTitle: "將 PDF 拖曳至此，或點擊選擇檔案",
    dropSubtitle: "僅支援 PDF 檔案",
    dropButton: "選擇 PDF 檔案",
    dropLimits: "上限 25 MB • 最多 200 頁 • 不會修改原始檔案",
    openingEditor: "正在開啟 PDF 編輯器…",
    localOnlyBadge: "檔案絕不離開您的裝置",
    errors: {
      NOT_PDF: "此檔案不是有效的 PDF，請選擇 .pdf 檔案。",
      FILE_TOO_LARGE: "檔案超過 25 MB 上限。",
      TOO_MANY_PAGES: "文件超過 200 頁上限。",
      PDF_ENCRYPTED: "此 PDF 受密碼保護，請先解除密碼。",
      CORRUPT_PDF: "無法讀取此 PDF，檔案可能已損毀。",
      STORAGE: "瀏覽器暫存空間受限，請在編輯器內重新選擇檔案。",
    },
  },
  ja: {
    dropTitle: "ここにPDFをドロップ、またはタップして選択",
    dropSubtitle: "PDFファイルのみ対応",
    dropButton: "PDFファイルを選択",
    dropLimits: "最大 25 MB • 最大 200 ページ • 元ファイルは変更されません",
    openingEditor: "PDFエディタを開いています…",
    localOnlyBadge: "ファイルは端末内に留まります",
    errors: {
      NOT_PDF: "有効なPDFファイルではありません。.pdf 形式を選択してください。",
      FILE_TOO_LARGE: "ファイルサイズが 25 MB を超えています。",
      TOO_MANY_PAGES: "200ページを超える文書です。",
      PDF_ENCRYPTED: "パスワード保護されたPDFです。ロックを解除してください。",
      CORRUPT_PDF: "PDFを読み込めませんでした。再書き出しをお試しください。",
      STORAGE: "ブラウザの一時保存領域が制限されています。",
    },
  },
  ko: {
    dropTitle: "여기에 PDF를 놓거나 탭해서 파일을 선택하세요",
    dropSubtitle: "PDF 파일만 지원",
    dropButton: "PDF 파일 선택",
    dropLimits: "최대 25 MB • 최대 200페이지 • 원본 파일은 수정되지 않습니다",
    openingEditor: "PDF 편집기를 여는 중…",
    localOnlyBadge: "파일이 기기 밖으로 전송되지 않습니다",
    errors: {
      NOT_PDF: "올바른 PDF 파일이 아닙니다. .pdf 파일을 선택해 주세요.",
      FILE_TOO_LARGE: "파일 크기가 25 MB 제한을 초과했습니다.",
      TOO_MANY_PAGES: "문서가 200페이지를 초과합니다.",
      PDF_ENCRYPTED: "비밀번호로 보호된 PDF입니다. 암호를 해제해 주세요.",
      CORRUPT_PDF: "이 PDF를 읽을 수 없습니다. 다시 내보내 주세요.",
      STORAGE: "브라우저 임시 저장소가 제한되어 있습니다.",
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
            ? "border-avion bg-air/40/60"
            : "border-air-deep hover:border-avion hover:bg-envelope/50"
        )}
      >
        <input {...inputProps} />

        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-air/40 text-avion">
          {busy ? (
            <Loader2 className="h-7 w-7 animate-spin" />
          ) : (
            <FileText className="h-7 w-7" />
          )}
        </div>

        <p className="text-lg font-bold text-ink">
          {busy ? copy.openingEditor : copy.dropTitle}
        </p>
        <p className="mt-1 text-sm text-ink-soft">{copy.dropSubtitle}</p>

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

        <p className="mt-4 text-xs text-ink-soft">{copy.dropLimits}</p>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-air-deep bg-air/40 px-3.5 py-1.5 text-xs font-semibold text-avion-deep">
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
