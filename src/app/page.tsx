import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SITE_CONFIG } from "@/config/site";
import {
  isEnabledLocale,
  isSearchCrawler,
  matchAcceptLanguage,
} from "@/lib/i18n/locales";

export default async function RootPage() {
  const hdrs = await headers();
  const ua = hdrs.get("user-agent");

  // Never redirect search crawlers by Accept-Language — always serve /en
  if (isSearchCrawler(ua)) {
    redirect(`/${SITE_CONFIG.defaultLocale}`);
  }

  // Saved locale cookie takes precedence (with legacy cookie fallback)
  const cookieStore = await cookies();
  const saved =
    cookieStore.get(SITE_CONFIG.localeCookieName)?.value ||
    cookieStore.get(SITE_CONFIG.legacyLocaleCookieName)?.value;
  if (isEnabledLocale(saved)) {
    redirect(`/${saved}`);
  }

  // Otherwise honor Accept-Language header, falling back to /en
  const detected = matchAcceptLanguage(hdrs.get("accept-language"));
  redirect(`/${detected ?? SITE_CONFIG.defaultLocale}`);
}
