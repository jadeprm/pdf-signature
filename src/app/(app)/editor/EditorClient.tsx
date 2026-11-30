"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import type { Locale } from "@/config/site";
import { getDictionary, getLocaleMeta, resolveLocale } from "@/lib/i18n";
import { LocaleFontLoader } from "@/components/layout/LocaleFontLoader";
import { clearPendingPdf, loadPendingPdf } from "@/lib/storage/idb";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";

const PlacementEditor = dynamic(
  () =>
    import("@/components/pdf/PlacementEditor").then((m) => m.PlacementEditor),
  { ssr: false }
);

export function EditorClient({ initialLang }: { initialLang?: string }) {
  const locale: Locale = resolveLocale(initialLang);
  const meta = getLocaleMeta(locale);
  const dict = getDictionary(locale);

  const [loading, setLoading] = React.useState(true);
  const [pdfFile, setPdfFile] = React.useState<{
    name: string;
    bytes: Uint8Array;
  } | null>(null);

  React.useEffect(() => {
    let alive = true;
    void loadPendingPdf().then((record) => {
      if (!alive) return;
      if (record) {
        setPdfFile(record);
      }
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  const handleChangePdf = () => {
    void clearPendingPdf();
    setPdfFile(null);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-ink-soft">
          <Loader2 className="h-5 w-5 animate-spin text-avion" />
          <span>{dict.common.loading}</span>
        </div>
      </div>
    );
  }

  if (!pdfFile) {
    return (
      <main
        lang={locale}
        dir={meta.dir}
        className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center bg-white px-4 py-10"
      >
        <LocaleFontLoader locale={locale} />
        <Link
          href={`/${locale}/sign-pdf`}
          className="mb-6 inline-flex w-fit items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-avion"
        >
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          <span>{dict.nav.signPdf}</span>
        </Link>

        <h1 className="text-2xl font-bold text-ink sm:text-3xl">
          {dict.editor.emptyTitle}
        </h1>
        <p className="mt-2 text-sm text-ink-soft">
          {dict.editor.emptySubtitle}
        </p>

        <div className="mt-6">
          <PdfDropzone
            locale={locale}
            mode="inline"
            onPdfLoaded={(name, bytes) => setPdfFile({ name, bytes })}
          />
        </div>

        <p className="mt-5 flex items-center gap-1.5 text-xs text-avion-deep">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{dict.editor.localNotice}</span>
        </p>
      </main>
    );
  }

  return (
    <div lang={locale} dir={meta.dir}>
      <LocaleFontLoader locale={locale} />
      <PlacementEditor
        locale={locale}
        pdfName={pdfFile.name}
        pdfBytes={pdfFile.bytes}
        onChangePdf={handleChangePdf}
      />
    </div>
  );
}
