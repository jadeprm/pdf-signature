import Link from "next/link";
import { ShieldCheck, CheckCircle2, HelpCircle, ArrowRight } from "lucide-react";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isDraftLocale } from "@/lib/i18n/locales";
import { DraftBanner } from "./DraftBanner";
import { AdSlot } from "@/components/ads/AdSlot";
import { ConsentAndAdSenseScripts } from "@/components/ads/ConsentAndAdSenseScripts";
import { softwareApplicationJsonLd, faqPageJsonLd } from "@/lib/seo/metadata";
import {
  effectiveIsDraft,
  formatCopyRespectingMarkers,
  hasReviewMarkers,
} from "@/lib/content/review-markers";
import { EnvelopeDropzone } from "@/components/pdf/EnvelopeDropzone";

export interface ToolLandingContent {
  subpath: string;
  isDraft: boolean;
  mode: "dropzone" | "requestCta";
  badge: string;
  h1: string;
  subtitle: string;
  privacyNote: string;
  ctaLabel?: string;
  ctaHref?: string;
  sections: Array<{ heading: string; paragraphs: string[]; bullets?: string[] }>;
  faqs: Array<{ q: string; a: string }>;
}

export function ToolLandingShell({
  locale,
  content,
}: {
  locale: Locale;
  content: ToolLandingContent;
}) {
  const allCopy = [
    ...content.sections.flatMap((s) => [...s.paragraphs, ...(s.bullets ?? [])]),
    ...content.faqs.flatMap((f) => [f.q, f.a]),
  ].join("\n");
  const isDraft =
    isDraftLocale(locale) ||
    effectiveIsDraft(content.isDraft, hasReviewMarkers(allCopy));

  const safeSections = content.sections.map((sec) => ({
    heading: formatCopyRespectingMarkers(sec.heading),
    paragraphs: sec.paragraphs
      .map((p) => formatCopyRespectingMarkers(p))
      .filter(Boolean),
    bullets: sec.bullets
      ?.map((b) => formatCopyRespectingMarkers(b))
      .filter(Boolean),
  }));

  const safeFaqs = content.faqs.map((f) => ({
    q: formatCopyRespectingMarkers(f.q),
    a: formatCopyRespectingMarkers(f.a),
  }));

  const jsonLd = softwareApplicationJsonLd({
    name: `${SITE_CONFIG.brandName} — ${content.h1}`,
    description: content.subtitle,
    url: `${SITE_CONFIG.siteUrl}/${locale}${content.subpath}`,
    locale,
  });

  const faqLd = faqPageJsonLd(
    safeFaqs.map((f) => ({ question: f.q, answer: f.a })),
    locale
  );

  return (
    <>
      <ConsentAndAdSenseScripts enabled={!isDraft} />
      <DraftBanner isDraft={isDraft} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:py-14">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            {content.h1}
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base text-ink-soft">
            {content.subtitle}
          </p>
        </div>

        <div className="mt-8">
          {content.mode === "dropzone" ? (
            <EnvelopeDropzone locale={locale} />
          ) : (
            <div className="rounded-[8px] border border-air-deep bg-white p-8 text-center">
              <p className="text-base font-bold text-ink">
                {content.privacyNote}
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={content.ctaHref || "/dashboard/new"}
                  className="inline-flex h-12 items-center gap-2 rounded-[6px] bg-ink px-5 text-base font-semibold text-envelope transition-colors hover:bg-avion"
                >
                  <span>{content.ctaLabel}</span>
                  <ArrowRight className="h-4 w-4 rtl:rotate-180" />
                </Link>
                <Link
                  href={`/${locale}/sign-pdf`}
                  className="inline-flex h-12 items-center rounded-[6px] border border-ink/25 bg-white px-5 text-sm font-semibold text-ink transition-colors hover:border-avion hover:text-avion"
                >
                  {locale === "th"
                    ? "หรือเซ็น PDF เองบนเครื่องฟรี"
                    : "Or self-sign locally for free"}
                </Link>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-[8px] border border-air-deep bg-air/40 p-4 text-sm text-ink">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-avion" />
          <p>{content.privacyNote}</p>
        </div>

        {/* Substantial 600+ word educational & how-to publisher content */}
        <div className="mt-12 space-y-10">
          {safeSections.map((sec) => (
            <section
              key={sec.heading}
              className="rounded-[8px] border border-air-deep bg-white p-6 sm:p-8"
            >
              <h2 className="font-display text-xl font-bold text-ink">
                {sec.heading}
              </h2>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-ink-soft sm:text-base">
                {sec.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
              {sec.bullets && sec.bullets.length > 0 && (
                <ul className="mt-4 space-y-2 text-sm text-ink-soft sm:text-base">
                  {sec.bullets.map((b, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-avion" />
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {/* FAQ Section */}
          <section className="rounded-[8px] border border-air-deep bg-white p-6 sm:p-8">
            <h2 className="font-display flex items-center gap-2 text-xl font-bold text-ink">
              <HelpCircle className="h-5 w-5 text-avion" />
              <span>
                {locale === "th" ? "คำถามที่พบบ่อย" : "Frequently Asked Questions"}
              </span>
            </h2>
            <div className="mt-4 divide-y divide-air-deep">
              {safeFaqs.map((item) => (
                <div key={item.q} className="py-4 first:pt-0 last:pb-0">
                  <h3 className="font-bold text-ink">{item.q}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                    {item.a}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Policy-safe ad slot (suppressed while draft === true; >= 150px margin when published) */}
        <AdSlot slotEnvKey="tool" format="horizontal" isDraft={isDraft} />
      </main>
    </>
  );
}
