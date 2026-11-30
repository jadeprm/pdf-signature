/**
 * All locales supported by the codebase architecture.
 * Active locales at runtime are gated by `NEXT_PUBLIC_LOCALES_ENABLED` so
 * draft languages can ship disabled until native-speaker review completes.
 */
export const ALL_SUPPORTED_LOCALES = [
  "en",
  "th",
  "hi",
  "bn",
  "ur",
  "zh-Hans",
  "zh-Hant",
  "ja",
  "ko",
] as const;

export type Locale = (typeof ALL_SUPPORTED_LOCALES)[number];

/**
 * Locales with complete UI dictionaries currently checked in.
 * Expanded cleanly in Phases 3 & 4 as each language dictionary lands.
 */
export const DICTIONARY_LOCALES = [
  "en",
  "th",
  "hi",
  "bn",
  "ur",
  "zh-Hans",
  "zh-Hant",
  "ja",
  "ko",
] as const satisfies readonly Locale[];
export type DictionaryLocale = (typeof DICTIONARY_LOCALES)[number];

/**
 * Locales still in draft pending native-speaker review (never indexed or shown ads).
 */
export const DRAFT_LOCALES: ReadonlySet<Locale> = new Set<Locale>([
  "hi",
  "bn",
  "ur",
  "zh-Hans",
  "zh-Hant",
  "ja",
  "ko",
]);

/**
 * Resolves enabled locales from `NEXT_PUBLIC_LOCALES_ENABLED`:
 * - Unset / empty: defaults to `["en", "th"]` so draft Asian locales stay disabled in prod.
 * - `"all"` or `"*"`: enables all locales that have dictionaries checked in.
 * - Comma-separated list (e.g. `"en,th,hi,bn,ur"`): enables those supported locales (+ `"en"`).
 */
export function getEnabledLocales(
  env?: NodeJS.ProcessEnv
): readonly Locale[] {
  // Direct `process.env.NEXT_PUBLIC_LOCALES_ENABLED` access ensures Next.js inlines
  // the flag into client bundles so SSR and client hydration always match.
  const raw = (
    env ? env.NEXT_PUBLIC_LOCALES_ENABLED : process.env.NEXT_PUBLIC_LOCALES_ENABLED
  )?.trim();
  const available = new Set<string>(DICTIONARY_LOCALES);

  if (!raw) {
    return ["en", "th"].filter((l) => available.has(l)) as Locale[];
  }
  if (raw === "all" || raw === "*") {
    return [...DICTIONARY_LOCALES];
  }

  const requested = raw
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is Locale => available.has(s));

  if (!requested.includes("en")) {
    requested.unshift("en");
  }
  return Array.from(new Set(requested));
}

export const ENABLED_LOCALES = DICTIONARY_LOCALES;

/**
 * Planned Wave-3 locales ready for zero-code-change enablement (dictionaries + content only).
 */
export const PLANNED_LOCALES = [
  "id",
  "vi",
  "ms",
  "ta",
  "te",
  "es",
  "pt-BR",
  "ar",
  "he",
] as const;

export type AnyLocaleCode = Locale | (typeof PLANNED_LOCALES)[number];

/**
 * Single source of truth for Brand & Domain constants.
 * Defaults: "playdf" / "playdf.app" — override via env vars without code changes.
 */
function sanitizeBrandValue(raw: string | undefined, fallback: string): string {
  const val = raw?.trim();
  if (!val || /^\[.+\]$/.test(val)) return fallback;
  return val;
}

export const BRAND_NAME = sanitizeBrandValue(
  process.env.NEXT_PUBLIC_BRAND_NAME,
  "playdf"
);

export const BRAND_DOMAIN = sanitizeBrandValue(
  process.env.NEXT_PUBLIC_SITE_DOMAIN,
  "playdf.app"
);

function normalizeOriginUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

/**
 * Resolves the canonical public site URL:
 * 1. NEXT_PUBLIC_SITE_URL
 * 2. Vercel VERCEL_PROJECT_PRODUCTION_URL (with https://)
 * 3. Vercel VERCEL_URL (preview deployments, with https://)
 * 4. https://${BRAND_DOMAIN} in production, or http://localhost:3000 in local dev
 *
 * In production builds (VERCEL_ENV === "production" or STRICT_PROD_URL === "1"),
 * throws immediately if the resolved URL points to localhost / 127.0.0.1.
 */
export function resolveSiteUrl(env: NodeJS.ProcessEnv = process.env): string {
  const explicit = env.NEXT_PUBLIC_SITE_URL?.trim();
  const vercelProd = env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  const vercelPreview = env.VERCEL_URL?.trim();
  const domain = sanitizeBrandValue(env.NEXT_PUBLIC_SITE_DOMAIN, "playdf.app");

  let url: string;
  if (explicit) {
    url = normalizeOriginUrl(explicit);
  } else if (vercelProd) {
    url = normalizeOriginUrl(vercelProd);
  } else if (vercelPreview) {
    url = normalizeOriginUrl(vercelPreview);
  } else if (env.NODE_ENV === "production") {
    url = `https://${domain}`;
  } else {
    url = "http://localhost:3000";
  }

  const strictProd =
    env.VERCEL_ENV === "production" || env.STRICT_PROD_URL === "1";
  if (strictProd && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url)) {
    throw new Error(
      `Invalid production NEXT_PUBLIC_SITE_URL ("${url}"): localhost is forbidden in production builds. Set NEXT_PUBLIC_SITE_URL to your public https:// origin.`
    );
  }

  return url;
}

export const SITE_CONFIG = {
  brandName: BRAND_NAME,
  domain: BRAND_DOMAIN,
  get siteUrl(): string {
    return resolveSiteUrl();
  },
  get mailSubdomain(): string {
    const raw = process.env.MAIL_SUBDOMAIN?.trim();
    if (raw && !raw.includes("[")) return raw;
    return `mail.${this.domain}`;
  },
  defaultLocale: "en" as const,
  get locales(): readonly Locale[] {
    return getEnabledLocales();
  },
  allSupportedLocales: ALL_SUPPORTED_LOCALES,
  localeCookieName: "playdf_locale",
  legacyLocaleCookieName: "sealdee_locale",

  // Upload & PDF limits
  maxPdfBytes: 25 * 1024 * 1024, // 25 MB
  maxPdfPages: 200,
  maxSignaturePngBytes: 5 * 1024 * 1024, // 5 MB
  maxSignatureDimension: 4000,

  // Free-tier request quotas (self-sign is unlimited)
  dailyDocLimit: Number(process.env.DAILY_DOC_LIMIT || 5),
  monthlyDocLimit: Number(process.env.MONTHLY_DOC_LIMIT || 30),
  maxRecipients: 10,
  maxMessageLength: 1000,
  defaultExpiryDays: 14,
  maxExpiryDays: 30,

  // Retention (days)
  completedRetentionDays: 30,
  draftExpiredRetentionDays: 7,
  preDeletionWarningDays: 3,
  auditSummaryRetentionDays: 365,
  rateLimitRetentionHours: 48,

  // Security & abuse
  autoSuspendAbuseReports: Number(process.env.AUTO_SUSPEND_ABUSE_REPORTS || 3),
  maxUserAgentLength: 200,
  maxAuditMetaBytes: 1024,
  maxDbTextBytes: 10 * 1024, // 10 KB hard cap
  dbSizeLimitMb: Number(process.env.DB_SIZE_LIMIT_MB || 500),
  dbSizeWarnRatio: 0.7,
} as const;
