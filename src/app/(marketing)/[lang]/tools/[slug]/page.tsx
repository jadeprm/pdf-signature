import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@/lib/i18n";
import {
  buildLocalizedMetadata,
  howToJsonLd,
} from "@/lib/seo/metadata";
import { getCountryLandingPage } from "@/lib/content/country-pages";
import { ToolLandingShell } from "@/components/content/ToolLandingShell";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}): Promise<Metadata> {
  const { lang, slug } = await params;
  if (!isLocale(lang)) return {};
  const entry = getCountryLandingPage(lang, slug);
  if (!entry) return {};
  return buildLocalizedMetadata({
    locale: lang,
    subpath: `/tools/${slug}`,
    title: entry.h1,
    description: entry.subtitle,
    isDraft: true,
  });
}

export default async function CountryToolLandingPage({
  params,
}: {
  params: Promise<{ lang: string; slug: string }>;
}) {
  const { lang, slug } = await params;
  if (!isLocale(lang)) notFound();
  const entry = getCountryLandingPage(lang, slug);
  if (!entry) notFound();

  const howTo = howToJsonLd({
    name: entry.h1,
    description: entry.subtitle,
    steps: entry.howToSteps,
    locale: lang,
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howTo) }}
      />
      <ToolLandingShell locale={lang} content={entry} />
    </>
  );
}
