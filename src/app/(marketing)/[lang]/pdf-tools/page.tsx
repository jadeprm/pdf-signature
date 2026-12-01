import { notFound } from "next/navigation";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary, isLocale } from "@/lib/i18n";
import { buildLocalizedMetadata } from "@/lib/seo/metadata";
import { DraftBanner } from "@/components/content/DraftBanner";
import { ConsentAndAdSenseScripts } from "@/components/ads/ConsentAndAdSenseScripts";
import { AdSlot } from "@/components/ads/AdSlot";
import { PrivacyLine } from "@/components/pdf-tools/parts";
import { ToolsGrid, toolLandingIsDraft } from "@/components/pdf-tools/ToolsLanding";
import { TOOLS_HUB_SUBPATH } from "@/lib/pdf-tools/registry";

export function generateStaticParams() {
  return SITE_CONFIG.locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  const locale: Locale = isLocale(lang) ? lang : SITE_CONFIG.defaultLocale;
  const t = getDictionary(locale).tools;
  return buildLocalizedMetadata({
    locale,
    subpath: TOOLS_HUB_SUBPATH,
    title: t.hubTitle,
    description: t.hubSubtitle,
    isDraft: toolLandingIsDraft(locale),
  });
}

export default async function PdfToolsHub({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const t = getDictionary(locale).tools;
  const isDraft = toolLandingIsDraft(locale);
  return (
    <>
      <ConsentAndAdSenseScripts enabled={!isDraft} />
      <DraftBanner isDraft={isDraft} />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:py-14">
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{t.hubTitle}</h1>
        <p className="mt-3 max-w-2xl text-base text-ink-soft">{t.hubSubtitle}</p>
        <div className="mt-3">
          <PrivacyLine text={t.privacyLine} />
        </div>
        <div className="mt-8">
          <ToolsGrid locale={locale} />
        </div>
        <AdSlot slotEnvKey="tool" format="horizontal" isDraft={isDraft} />
      </main>
    </>
  );
}
