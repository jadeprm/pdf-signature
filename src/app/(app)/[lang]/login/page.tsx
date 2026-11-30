import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { getDictionary, getLocaleMeta, isLocale } from "@/lib/i18n";
import { LocaleFontLoader } from "@/components/layout/LocaleFontLoader";
import { LoginClient } from "./LoginClient";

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
    title: dict.nav.login,
    robots: { index: false, follow: false },
  };
}

export default async function LoginPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const locale: Locale = lang;
  const meta = getLocaleMeta(locale);
  return (
    <div lang={locale} dir={meta.dir}>
      <LocaleFontLoader locale={locale} />
      <React.Suspense fallback={null}>
        <LoginClient locale={locale} />
      </React.Suspense>
    </div>
  );
}
