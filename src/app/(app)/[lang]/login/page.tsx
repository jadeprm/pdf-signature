import * as React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_CONFIG, type Locale } from "@/config/site";
import { isLocale } from "@/lib/i18n";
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
  return {
    title: locale === "th" ? "เข้าสู่ระบบ" : "Sign in",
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
  return (
    <React.Suspense fallback={null}>
      <LoginClient locale={locale} />
    </React.Suspense>
  );
}
