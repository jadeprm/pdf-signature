import {
  DRAFT_LOCALES,
  SITE_CONFIG,
  getEnabledLocales,
  type AnyLocaleCode,
  type Locale,
} from "@/config/site";
import type { DateFormat, NumeralSystem } from "@/lib/pdf/types";

export interface LocaleMeta {
  code: AnyLocaleCode;
  bcp47: string;
  ogLocale: string;
  nativeName: string;
  englishName: string;
  dir: "ltr" | "rtl";
  defaultCalendar:
    | "gregory"
    | "buddhist"
    | "japanese"
    | "roc"
    | "indian"
    | "islamic-umalqura"
    | "bangla";
  defaultDateFormat: DateFormat;
  defaultNumeralSystem: NumeralSystem;
  currency: string;
  market: string;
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
    defaultDateFormat: "iso",
    defaultNumeralSystem: "latin",
    currency: "USD",
    market: "Global",
  },
  th: {
    code: "th",
    bcp47: "th-TH",
    ogLocale: "th_TH",
    nativeName: "ไทย",
    englishName: "Thai",
    dir: "ltr",
    defaultCalendar: "buddhist",
    defaultDateFormat: "th",
    defaultNumeralSystem: "latin",
    currency: "THB",
    market: "Thailand",
  },
  hi: {
    code: "hi",
    bcp47: "hi-IN",
    ogLocale: "hi_IN",
    nativeName: "हिन्दी",
    englishName: "Hindi",
    dir: "ltr",
    defaultCalendar: "gregory",
    defaultDateFormat: "dmy_slash",
    defaultNumeralSystem: "latin",
    currency: "INR",
    market: "India",
  },
  bn: {
    code: "bn",
    bcp47: "bn-BD",
    ogLocale: "bn_BD",
    nativeName: "বাংলা",
    englishName: "Bengali",
    dir: "ltr",
    defaultCalendar: "gregory",
    defaultDateFormat: "dmy_dash",
    defaultNumeralSystem: "beng",
    currency: "BDT",
    market: "Bangladesh",
  },
  ur: {
    code: "ur",
    bcp47: "ur-PK",
    ogLocale: "ur_PK",
    nativeName: "اردو",
    englishName: "Urdu",
    dir: "rtl",
    defaultCalendar: "gregory",
    defaultDateFormat: "dmy_dash",
    defaultNumeralSystem: "latin",
    currency: "PKR",
    market: "Pakistan",
  },
  "zh-Hans": {
    code: "zh-Hans",
    bcp47: "zh-CN",
    ogLocale: "zh_CN",
    nativeName: "简体中文",
    englishName: "Chinese (Simplified)",
    dir: "ltr",
    defaultCalendar: "gregory",
    defaultDateFormat: "ymd_cjk",
    defaultNumeralSystem: "latin",
    currency: "CNY",
    market: "China",
  },
  "zh-Hant": {
    code: "zh-Hant",
    bcp47: "zh-TW",
    ogLocale: "zh_TW",
    nativeName: "繁體中文",
    englishName: "Chinese (Traditional)",
    dir: "ltr",
    defaultCalendar: "roc",
    defaultDateFormat: "roc",
    defaultNumeralSystem: "latin",
    currency: "TWD",
    market: "Taiwan / Hong Kong",
  },
  ja: {
    code: "ja",
    bcp47: "ja-JP",
    ogLocale: "ja_JP",
    nativeName: "日本語",
    englishName: "Japanese",
    dir: "ltr",
    defaultCalendar: "japanese",
    defaultDateFormat: "jp_reiwa",
    defaultNumeralSystem: "latin",
    currency: "JPY",
    market: "Japan",
  },
  ko: {
    code: "ko",
    bcp47: "ko-KR",
    ogLocale: "ko_KR",
    nativeName: "한국어",
    englishName: "Korean",
    dir: "ltr",
    defaultCalendar: "gregory",
    defaultDateFormat: "kr_dot",
    defaultNumeralSystem: "latin",
    currency: "KRW",
    market: "Korea",
  },
  id: {
    code: "id",
    bcp47: "id-ID",
    ogLocale: "id_ID",
    nativeName: "Bahasa Indonesia",
    englishName: "Indonesian",
    dir: "ltr",
    defaultCalendar: "gregory",
    defaultDateFormat: "dmy_slash",
    defaultNumeralSystem: "latin",
    currency: "IDR",
    market: "Indonesia",
  },
  vi: {
    code: "vi",
    bcp47: "vi-VN",
    ogLocale: "vi_VN",
    nativeName: "Tiếng Việt",
    englishName: "Vietnamese",
    dir: "ltr",
    defaultCalendar: "gregory",
    defaultDateFormat: "dmy_slash",
    defaultNumeralSystem: "latin",
    currency: "VND",
    market: "Vietnam",
  },
  ms: {
    code: "ms",
    bcp47: "ms-MY",
    ogLocale: "ms_MY",
    nativeName: "Bahasa Melayu",
    englishName: "Malay",
    dir: "ltr",
    defaultCalendar: "gregory",
    defaultDateFormat: "dmy_slash",
    defaultNumeralSystem: "latin",
    currency: "MYR",
    market: "Malaysia",
  },
  ta: {
    code: "ta",
    bcp47: "ta-IN",
    ogLocale: "ta_IN",
    nativeName: "தமிழ்",
    englishName: "Tamil",
    dir: "ltr",
    defaultCalendar: "gregory",
    defaultDateFormat: "dmy_slash",
    defaultNumeralSystem: "latin",
    currency: "INR",
    market: "India / Singapore",
  },
  te: {
    code: "te",
    bcp47: "te-IN",
    ogLocale: "te_IN",
    nativeName: "తెలుగు",
    englishName: "Telugu",
    dir: "ltr",
    defaultCalendar: "gregory",
    defaultDateFormat: "dmy_slash",
    defaultNumeralSystem: "latin",
    currency: "INR",
    market: "India",
  },
  es: {
    code: "es",
    bcp47: "es-ES",
    ogLocale: "es_ES",
    nativeName: "Español",
    englishName: "Spanish",
    dir: "ltr",
    defaultCalendar: "gregory",
    defaultDateFormat: "dmy_slash",
    defaultNumeralSystem: "latin",
    currency: "EUR",
    market: "Global Spanish",
  },
  "pt-BR": {
    code: "pt-BR",
    bcp47: "pt-BR",
    ogLocale: "pt_BR",
    nativeName: "Português (Brasil)",
    englishName: "Portuguese (Brazil)",
    dir: "ltr",
    defaultCalendar: "gregory",
    defaultDateFormat: "dmy_slash",
    defaultNumeralSystem: "latin",
    currency: "BRL",
    market: "Brazil",
  },
  ar: {
    code: "ar",
    bcp47: "ar-SA",
    ogLocale: "ar_SA",
    nativeName: "العربية",
    englishName: "Arabic",
    dir: "rtl",
    defaultCalendar: "islamic-umalqura",
    defaultDateFormat: "dmy_dash",
    defaultNumeralSystem: "latin",
    currency: "USD",
    market: "MENA",
  },
  he: {
    code: "he",
    bcp47: "he-IL",
    ogLocale: "he_IL",
    nativeName: "עברית",
    englishName: "Hebrew",
    dir: "rtl",
    defaultCalendar: "gregory",
    defaultDateFormat: "dmy_slash",
    defaultNumeralSystem: "latin",
    currency: "ILS",
    market: "Israel",
  },
};

export function isEnabledLocale(
  value: string | undefined | null,
  env: NodeJS.ProcessEnv = process.env
): value is Locale {
  if (!value) return false;
  return (getEnabledLocales(env) as readonly string[]).includes(value);
}

export function isDraftLocale(locale: Locale): boolean {
  return DRAFT_LOCALES.has(locale);
}

export function getLocaleMeta(locale: AnyLocaleCode): LocaleMeta {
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
  "yeti", // Naver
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

function mapChineseTag(tag: string): Locale | null {
  if (
    tag.includes("hant") ||
    tag.includes("-tw") ||
    tag.includes("-hk") ||
    tag.includes("-mo")
  ) {
    return "zh-Hant";
  }
  if (
    tag === "zh" ||
    tag.includes("hans") ||
    tag.includes("-cn") ||
    tag.includes("-sg")
  ) {
    return "zh-Hans";
  }
  return null;
}

/**
 * Matches an Accept-Language header or navigator.languages array against
 * enabled locales (highest q-value first). Returns null if no match.
 */
export function matchAcceptLanguage(
  acceptLanguage: string | null | undefined,
  enabledLocales: readonly Locale[] = getEnabledLocales()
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
    // Handle Chinese script/region mapping cleanly before generic prefix matching
    if (tag === "zh" || tag.startsWith("zh-")) {
      const zhTarget = mapChineseTag(tag);
      if (zhTarget && enabledLocales.includes(zhTarget)) return zhTarget;
    }

    // Exact match (case-insensitive)
    for (const loc of enabledLocales) {
      if (loc.toLowerCase() === tag) return loc;
    }

    // Base language prefix match (e.g. "th-th" -> "th", "ur-pk" -> "ur", "hi-in" -> "hi")
    const base = tag.split("-")[0];
    for (const loc of enabledLocales) {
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
  languages: readonly string[] | undefined | null,
  enabledLocales: readonly Locale[] = getEnabledLocales()
): Locale | null {
  if (!languages || languages.length === 0) return null;
  return matchAcceptLanguage(languages.join(","), enabledLocales);
}
