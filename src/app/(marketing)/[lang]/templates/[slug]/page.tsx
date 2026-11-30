import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShieldCheck, HelpCircle } from "lucide-react";
import { isLocale } from "@/lib/i18n";
import {
  buildLocalizedMetadata,
  faqPageJsonLd,
} from "@/lib/seo/metadata";
import { getTemplateEntry } from "@/lib/content/templates";
import { formatCopyRespectingMarkers } from "@/lib/content/review-markers";
import { DraftBanner } from "@/components/content/DraftBanner";
import { TemplateLaunchButton } from "@/components/pdf/TemplateLaunchButton";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const tpl = getTemplateEntry(lang, slug);
  if (!tpl) return {};
  return buildLocalizedMetadata({
    locale: lang,
    subpath: `/templates/${slug}`,
    title: tpl.title,
    description: tpl.subtitle,
    isDraft: true,
  });
}

export default async function CountryTemplatePage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const tpl = getTemplateEntry(lang, slug);
  if (!tpl) notFound();

  const faqLd = faqPageJsonLd(
    tpl.faqs.map((f) => ({ question: f.q, answer: f.a })),
    lang
  );
  const safeLegal = formatCopyRespectingMarkers(tpl.legalReviewNote);

  return (
    <>
      <DraftBanner isDraft />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
        <div className="text-center">
          <span className="inline-flex rounded-full border border-air-deep bg-air/40 px-3 py-1 text-xs font-semibold text-avion-deep">
            {tpl.market} • Fill &amp; Sign Skeleton
          </span>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {tpl.title}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base text-ink-soft">
            {tpl.subtitle}
          </p>
        </div>

        <div className="mt-8 rounded-[8px] border border-air-deep bg-white p-6 sm:p-8">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-soft">
            Skeleton preview ({tpl.pdfFilename})
          </p>
          <div className="mt-3 overflow-x-auto rounded-md border border-air-deep bg-envelope p-4 font-mono text-xs leading-relaxed text-ink">
            <p className="font-bold">{tpl.pdfHeading}</p>
            <p className="mt-1 text-ink-soft">{tpl.pdfSubtitle}</p>
            <hr className="my-3 border-air-deep" />
            {tpl.pdfLines.map((line, i) => (
              <p key={i} className="min-h-[1rem] break-all sm:break-normal">
                {line}
              </p>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <TemplateLaunchButton
              locale={lang}
              filename={tpl.pdfFilename}
              heading={tpl.pdfHeading}
              subtitle={tpl.pdfSubtitle}
              lines={tpl.pdfLines}
            />
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-avion">
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>Generated 100% locally in your browser — zero uploads</span>
            </span>
          </div>

          {safeLegal && (
            <p className="mt-4 text-xs text-ink-soft">{safeLegal}</p>
          )}
        </div>

        {tpl.faqs.length > 0 && (
          <section className="mt-10 rounded-[8px] border border-air-deep bg-white p-6 sm:p-8">
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-ink">
              <HelpCircle className="h-5 w-5 text-avion" />
              <span>FAQ</span>
            </h2>
            <dl className="mt-4 space-y-4">
              {tpl.faqs.map((f) => (
                <div key={f.q} className="border-t border-air-deep pt-3 first:border-t-0 first:pt-0">
                  <dt className="text-sm font-bold text-ink">{f.q}</dt>
                  <dd className="mt-1 text-sm text-ink-soft">{f.a}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </main>
    </>
  );
}
