import { notFound } from "next/navigation";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isLocale } from "@/lib/i18n";
import { getToolLandingContent } from "@/lib/content/tool-pages";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { ToolLandingShell } from "@/components/content/ToolLandingShell";

export function generateStaticParams() {
  return SITE_CONFIG.locales.map((lang) => ({ lang }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : SITE_CONFIG.defaultLocale;
  const c = getToolLandingContent("requestSignatures", locale);
  return buildLocalizedMetadata({
    locale,
    subpath: c.subpath,
    title: c.h1,
    description: c.subtitle,
    isDraft: c.isDraft,
  });
}

export default async function RequestSignaturesLandingPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <ToolLandingShell
      locale={lang}
      content={getToolLandingContent("requestSignatures", lang)}
    />
  );
}
