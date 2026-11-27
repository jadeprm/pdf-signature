import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary, isLocale } from "@/lib/i18n";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { Badge } from "@/components/ui/badge";

export function generateStaticParams() {
  return SITE_CONFIG.locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : SITE_CONFIG.defaultLocale;
  const dict = getDictionary(locale);
  return {
    title: dict.signLanding.title,
    description: dict.signLanding.subtitle,
  };
}

export default async function SignPdfLandingPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const dict = getDictionary(locale);

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
      <div className="text-center">
        <Badge variant="teal" className="mb-3">
          {dict.common.freeBadge}
        </Badge>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          {dict.signLanding.title}
        </h1>
        <p className="mx-auto mt-3 max-w-2xl text-base text-slate-600">
          {dict.signLanding.subtitle}
        </p>
      </div>

      <div className="mt-8">
        <PdfDropzone locale={locale} mode="handoff" />
      </div>

      <div className="mt-6 flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-4 text-sm text-teal-900">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
        <p>{dict.signLanding.privacyPromise}</p>
      </div>

      <section className="mt-12">
        <h2 className="text-xl font-bold text-slate-900">
          {dict.signLanding.howToTitle}
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold text-slate-900">
              {dict.signLanding.step1Title}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              {dict.signLanding.step1Desc}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold text-slate-900">
              {dict.signLanding.step2Title}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              {dict.signLanding.step2Desc}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="font-bold text-slate-900">
              {dict.signLanding.step3Title}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600">
              {dict.signLanding.step3Desc}
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
