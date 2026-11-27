import {
  ENABLED_LOCALES,
  SITE_CONFIG,
  type AnyLocaleCode,
  type Locale,
} from "@/config/site";

export interface LocaleMeta {
  code: AnyLocaleCode;
  bcp47: string;
  ogLocale: string;
  nativeName: string;
  englishName: string;
  dir: "ltr" | "rtl";
  defaultCalendar: "gregory" | "buddhist" | "japanese" | "roc";
  currency: string;
}

export const LOCALE_METADATA: Record<AnyLocaleCode, LocaleMeta> = {
  en: {
    code: "en",
    bcp47: "en-US",
    ogLocale: "en_US",
    nativeName: "English",
    englishName: "English",
    dir: "ltr",
    defaultCalendar: "gregory",
    currency: "USD",
  },
  th: {
    code: "th",
    bcp47: "th-TH",
    ogLocale: "th_TH",
    nativeName: "ไทย",
    englishName: "Thai",
    dir: "ltr",
    defaultCalendar: "buddhist",
    currency: "THB",
  },
  id: {
    code: "id",
    bcp47: "id-ID",
    ogLocale: "id_ID",
    nativeName: "Bahasa Indonesia",
    englishName: "Indonesian",
    dir: "ltr",
    defaultCalendar: "gregory",
    currency: "IDR",
  },
  vi: {
    code: "vi",
    bcp47: "vi-VN",
    ogLocale: "vi_VN",
    nativeName: "Tiếng Việt",
    englishName: "Vietnamese",
    dir: "ltr",
    defaultCalendar: "gregory",
    currency: "VND",
  },
  ms: {
    code: "ms",
    bcp47: "ms-MY",
    ogLocale: "ms_MY",
    nativeName: "Bahasa Melayu",
    englishName: "Malay",
    dir: "ltr",
    defaultCalendar: "gregory",
    currency: "MYR",
  },
  ja: {
    code: "ja",
    bcp47: "ja-JP",
    ogLocale: "ja_JP",
    nativeName: "日本語",
    englishName: "Japanese",
    dir: "ltr",
    defaultCalendar: "japanese",
    currency: "JPY",
  },
  "zh-Hans": {
    code: "zh-Hans",
    bcp47: "zh-CN",
    ogLocale: "zh_CN",
    nativeName: "简体中文",
    englishName: "Chinese (Simplified)",
    dir: "ltr",
    defaultCalendar: "gregory",
    currency: "CNY",
  },
  "zh-Hant": {
    code: "zh-Hant",
    bcp47: "zh-TW",
    ogLocale: "zh_TW",
    nativeName: "繁體中文",
    englishName: "Chinese (Traditional)",
    dir: "ltr",
    defaultCalendar: "roc",
    currency: "TWD",
  },
  ko: {
    code: "ko",
    bcp47: "ko-KR",
    ogLocale: "ko_KR",
    nativeName: "한국어",
    englishName: "Korean",
    dir: "ltr",
    defaultCalendar: "gregory",
    currency: "KRW",
  },
  es: {
    code: "es",
    bcp47: "es-ES",
    ogLocale: "es_ES",
    nativeName: "Español",
    englishName: "Spanish",
    dir: "ltr",
    defaultCalendar: "gregory",
    currency: "EUR",
  },
  "pt-BR": {
    code: "pt-BR",
    bcp47: "pt-BR",
    ogLocale: "pt_BR",
    nativeName: "Português (Brasil)",
    englishName: "Portuguese (Brazil)",
    dir: "ltr",
    defaultCalendar: "gregory",
    currency: "BRL",
  },
  ar: {
    code: "ar",
    bcp47: "ar-SA",
    ogLocale: "ar_SA",
    nativeName: "العربية",
    englishName: "Arabic",
    dir: "rtl",
    defaultCalendar: "gregory",
    currency: "USD",
  },
  he: {
    code: "he",
    bcp47: "he-IL",
    ogLocale: "he_IL",
    nativeName: "עברית",
    englishName: "Hebrew",
    dir: "rtl",
    defaultCalendar: "gregory",
    currency: "ILS",
  },
};

export function isEnabledLocale(value: string | undefined | null): value is Locale {
  if (!value) return false;
  return (ENABLED_LOCALES as readonly string[]).includes(value);
}

export function getLocaleMeta(locale: Locale): LocaleMeta {
  return LOCALE_METADATA[locale] ?? LOCALE_METADATA[SITE_CONFIG.defaultLocale];
}

const CRAWLER_PATTERNS = [
  "googlebot",
  "mediapartners-google",
  "adsbot-google",
  "bingbot",
  "slurp",
  "duckduckbot",
  "baiduspider",
  "yandexbot",
  "applebot",
  "sogou",
  "exabot",
  "facebot",
  "facebookexternalhit",
  "twitterbot",
  "linkedinbot",
  "whatsapp",
  "slackbot",
  "telegrambot",
  "petalbot",
  "semrushbot",
  "ahrefsbot",
] as const;

/**
 * Identifies search engine and ad crawlers so we NEVER auto-redirect them
 * based on Accept-Language.
 */
export function isSearchCrawler(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  const lower = userAgent.toLowerCase();
  return CRAWLER_PATTERNS.some((p) => lower.includes(p));
}

/**
 * Matches an Accept-Language header or navigator.languages array against
 * enabled locales (highest q-value first). Returns null if no match.
 */
export function matchAcceptLanguage(
  acceptLanguage: string | null | undefined
): Locale | null {
  if (!acceptLanguage) return null;

  const entries = acceptLanguage
    .split(",")
    .map((part) => {
      const [rawTag, ...params] = part.trim().split(";");
      const qParam = params.find((p) => p.trim().startsWith("q="));
      const q = qParam ? Number(qParam.trim().slice(2)) : 1;
      return {
        tag: rawTag.trim().toLowerCase(),
        q: Number.isFinite(q) ? q : 0,
      };
    })
    .filter((e) => e.tag.length > 0 && e.q > 0)
    .sort((a, b) => b.q - a.q);

  for (const { tag } of entries) {
    // Exact match (case-insensitive)
    for (const loc of ENABLED_LOCALES) {
      if (loc.toLowerCase() === tag) return loc;
    }
    // Base language prefix match (e.g. "th-th" -> "th", "en-gb" -> "en")
    const base = tag.split("-")[0];
    for (const loc of ENABLED_LOCALES) {
      if (loc.toLowerCase() === base || loc.toLowerCase().startsWith(`${base}-`)) {
        return loc;
      }
    }
  }

  return null;
}

/**
 * Resolves the best locale from an ordered list of browser language tags.
 */
export function matchNavigatorLanguages(
  languages: readonly string[] | undefined | null
): Locale | null {
  if (!languages || languages.length === 0) return null;
  return matchAcceptLanguage(languages.join(","));
}
