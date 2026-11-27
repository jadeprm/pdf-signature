import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck, Sparkles, Smartphone, FileSignature, ArrowRight } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary, isLocale } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";

export function generateStaticParams() {
  return SITE_CONFIG.locales.map((lang) => ({ lang }));
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const dict = getDictionary(locale);

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:py-16">
      <section className="mx-auto max-w-3xl text-center">
        <div className="mb-4 flex flex-wrap items-center justify-center gap-2">
          <Badge variant="teal">{dict.common.freeBadge}</Badge>
          <Badge variant="slate">{dict.common.localOnlyBadge}</Badge>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl sm:leading-tight">
          {dict.home.heroTitle}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
          {dict.home.heroSubtitle}
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href={`/${locale}/sign-pdf`}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-6 text-base font-semibold text-white shadow-sm hover:bg-teal-800 sm:w-auto"
          >
            <FileSignature className="h-5 w-5" />
            <span>{dict.home.ctaSelfSign}</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="mt-16 grid gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {dict.home.featureLocalTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {dict.home.featureLocalDesc}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {dict.home.featureThaiTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {dict.home.featureThaiDesc}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <Smartphone className="h-6 w-6" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {dict.home.featureMobileTitle}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            {dict.home.featureMobileDesc}
          </p>
        </div>
      </section>
    </main>
  );
}
