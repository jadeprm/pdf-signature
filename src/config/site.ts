export const SITE_CONFIG = {
  brandName: process.env.NEXT_PUBLIC_BRAND_NAME || "[BRAND]",
  domain: process.env.NEXT_PUBLIC_SITE_DOMAIN || "[DOMAIN]",
  get siteUrl(): string {
    if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL;
    if (this.domain.startsWith("[")) return "http://localhost:3000";
    return `https://${this.domain}`;
  },
  get mailSubdomain(): string {
    return process.env.MAIL_SUBDOMAIN || `mail.${this.domain}`;
  },
  defaultLocale: "th" as const,
  locales: ["th", "en"] as const,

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

export type Locale = (typeof SITE_CONFIG.locales)[number];
