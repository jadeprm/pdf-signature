import { notFound } from "next/navigation";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary, isLocale } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { getTool } from "@/lib/pdf-tools/registry";
import { ToolLanding, toolLandingIsDraft } from "@/components/pdf-tools/ToolsLanding";

const tool = getTool("page-numbers")!;

export function generateStaticParams() {
  return SITE_CONFIG.locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : SITE_CONFIG.defaultLocale;
  const t = getDictionary(locale).tools;
  return buildLocalizedMetadata({
    locale,
    subpath: tool.landingSubpath,
    title: t[tool.nameKey],
    description: t[tool.descKey],
    isDraft: toolLandingIsDraft(locale),
  });
}

export default async function PageNumbersPdfLanding({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <ToolLanding tool={tool} locale={lang} />;
}
