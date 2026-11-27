import { z } from "zod";
import { resolveSiteUrl } from "@/config/site";

const productionEnvSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL"),
  BETTER_AUTH_SECRET: z.string().min(16, "BETTER_AUTH_SECRET"),
  R2_BUCKET_NAME: z.string().min(1, "R2_BUCKET_NAME"),
  R2_ACCESS_KEY_ID: z.string().min(1, "R2_ACCESS_KEY_ID"),
  R2_SECRET_ACCESS_KEY: z.string().min(1, "R2_SECRET_ACCESS_KEY"),
  RESEND_API_KEY: z.string().min(1, "RESEND_API_KEY"),
  MAIL_FROM: z.string().min(1, "MAIL_FROM"),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().min(1, "NEXT_PUBLIC_TURNSTILE_SITE_KEY"),
  TURNSTILE_SECRET_KEY: z.string().min(1, "TURNSTILE_SECRET_KEY"),
  CRON_SECRET: z.string().min(16, "CRON_SECRET"),
});

export interface EnvValidationResult {
  ok: boolean;
  missing: string[];
  siteUrl: string;
}

/**
 * Validates required server environment variables with Zod.
 * Returns only variable NAMES — never logs or exposes any secret values.
 */
export function validateServerEnv(
  env: NodeJS.ProcessEnv = process.env
): EnvValidationResult {
  const siteUrl = resolveSiteUrl(env);
  const parsed = productionEnvSchema.safeParse(env);
  const missing: string[] = [];

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const name = String(issue.path[0] || issue.message);
      if (name && !missing.includes(name)) missing.push(name);
    }
  }

  if (!env.R2_ENDPOINT && !env.R2_ACCOUNT_ID) {
    missing.push("R2_ACCOUNT_ID (or R2_ENDPOINT)");
  }

  return {
    ok: missing.length === 0,
    missing,
    siteUrl,
  };
}

export function isDatabaseConfigured(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return Boolean(env.DATABASE_URL?.trim());
}

export function isAuthBackendConfigured(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  if (!isDatabaseConfigured(env)) return false;
  if (env.NODE_ENV === "production") {
    return Boolean(env.BETTER_AUTH_SECRET && env.BETTER_AUTH_SECRET.length >= 16);
  }
  return true;
}

export function isStorageBackendConfigured(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return Boolean(
    env.R2_BUCKET_NAME &&
      env.R2_ACCESS_KEY_ID &&
      env.R2_SECRET_ACCESS_KEY &&
      (env.R2_ENDPOINT || env.R2_ACCOUNT_ID)
  );
}

export function isEmailBackendConfigured(
  env: NodeJS.ProcessEnv = process.env
): boolean {
  return Boolean(env.RESEND_API_KEY?.trim());
}

/**
 * Validates a `?next=` redirect target so only strictly same-origin relative
 * paths (e.g. "/dashboard", "/dashboard/new") are allowed. Rejects protocol-
 * relative ("//evil.com"), absolute URLs ("https://evil.com"), backslashes,
 * or control characters.
 */
export function sanitizeSameOriginNext(
  rawNext: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!rawNext) return fallback;
  const trimmed = rawNext.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /[\r\n\0]/.test(trimmed)
  ) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed, "https://same-origin.invalid");
    if (parsed.origin !== "https://same-origin.invalid") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}`;
  } catch {
    return fallback;
  }
}
