export const ENABLED_LOCALES = ["en", "th"] as const;
export type Locale = (typeof ENABLED_LOCALES)[number];

/**
 * Planned Wave-2 locales supported by the architecture (dictionaries + content
 * only — zero routing or component code changes required to enable).
 */
export const PLANNED_LOCALES = [
  "id",
  "vi",
  "ms",
  "ja",
  "zh-Hans",
  "zh-Hant",
  "ko",
  "es",
  "pt-BR",
  "ar",
  "he",
] as const;

export type AnyLocaleCode = Locale | (typeof PLANNED_LOCALES)[number];

/**
 * Single source of truth for Brand & Domain constants.
 * Working defaults: "playdf" / "playdf.app" — override via env vars without code changes.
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
  locales: ENABLED_LOCALES,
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
