import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SITE_CONFIG } from "@/config/site";
import { isEnabledLocale, isSearchCrawler } from "@/lib/i18n/locales";

export default async function RootPage() {
  const hdrs = await headers();
  const ua = hdrs.get("user-agent");

  // Search crawlers always resolve deterministically to the default locale (/en)
  if (isSearchCrawler(ua)) {
    redirect(`/${SITE_CONFIG.defaultLocale}`);
  }

  // Human visitors who explicitly chose a locale keep their preference
  const cookieStore = await cookies();
  const saved = cookieStore.get(SITE_CONFIG.localeCookieName)?.value;
  if (isEnabledLocale(saved)) {
    redirect(`/${saved}`);
  }

  // First-time visitors land on default (/en) and see a non-intrusive
  // Accept-Language suggestion banner if their browser prefers another locale.
  redirect(`/${SITE_CONFIG.defaultLocale}`);
}
