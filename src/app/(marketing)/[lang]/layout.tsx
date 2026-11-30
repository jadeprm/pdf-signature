import { notFound } from "next/navigation";
import "@fontsource/bricolage-grotesque/600.css";
import "@fontsource/bricolage-grotesque/700.css";
import "@fontsource/bricolage-grotesque/800.css";
import "@fontsource/anuphan/400.css";
import "@fontsource/anuphan/500.css";
import "@fontsource/anuphan/600.css";
import "@fontsource/anuphan/700.css";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getLocaleMeta, isLocale } from "@/lib/i18n";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { LocaleSuggestionBanner } from "@/components/layout/LocaleSuggestionBanner";
import { LocaleFontLoader } from "@/components/layout/LocaleFontLoader";
import { RtlPreviewSync } from "@/components/layout/RtlPreviewSync";
import { PdpaCookieBanner } from "@/components/ads/PdpaCookieBanner";

export function generateStaticParams() {
  return SITE_CONFIG.locales.map((lang) => ({ lang }));
}

export default async function MarketingLocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const meta = getLocaleMeta(locale);

  return (
    <div
      className="world-airmail flex min-h-screen flex-col"
      lang={locale}
      dir={meta.dir}
    >
      <LocaleFontLoader locale={locale} />
      <RtlPreviewSync locale={locale} />
      <LocaleSuggestionBanner locale={locale} />
      <SiteHeader locale={locale} />
      <div className="flex-1">{children}</div>
      <SiteFooter locale={locale} />
      <PdpaCookieBanner locale={locale} />
    </div>
  );
}
