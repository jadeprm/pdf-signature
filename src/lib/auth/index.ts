import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import * as React from "react";
import { getDb, schema } from "@/db";
import { SITE_CONFIG } from "@/config/site";
import { isAuthBackendConfigured } from "@/lib/env";
import { sendTransactionalEmail } from "@/lib/email/transport";
import { MagicLinkEmail } from "@/lib/email/templates/WorkflowEmails";
import { truncateUserAgent } from "@/lib/security/sanitize";

function createAuth() {
  if (!isAuthBackendConfigured()) {
    throw new Error("AUTH_BACKEND_NOT_CONFIGURED");
  }
  const db = getDb();
  const googleConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );

  const trustedOrigins = Array.from(
    new Set(
      [
        SITE_CONFIG.siteUrl,
        process.env.BETTER_AUTH_URL,
        process.env.VERCEL_PROJECT_PRODUCTION_URL
          ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
          : undefined,
        process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
      ].filter((v): v is string => Boolean(v && v.trim()))
    )
  );

  return betterAuth({
    appName: SITE_CONFIG.brandName,
    baseURL: process.env.BETTER_AUTH_URL || SITE_CONFIG.siteUrl,
    trustedOrigins,
    secret:
      process.env.BETTER_AUTH_SECRET ||
      (process.env.NODE_ENV !== "production"
        ? "dev-only-better-auth-secret-change-in-production-32bytes"
        : undefined),
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: schema.users,
        session: schema.sessions,
        account: schema.accounts,
        verification: schema.verifications,
      },
    }),
    databaseHooks: {
      session: {
        create: {
          before: async (session) => ({
            data: {
              ...session,
              userAgent: truncateUserAgent(session.userAgent) ?? undefined,
            },
          }),
        },
      },
    },
    socialProviders: googleConfigured
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          },
        }
      : undefined,
    plugins: [
      magicLink({
        expiresIn: 600,
        sendMagicLink: async ({ email, url }) => {
          await sendTransactionalEmail({
            to: email,
            subject: `${SITE_CONFIG.brandName} — Sign-in link`,
            react: React.createElement(MagicLinkEmail, { url }),
          });
        },
      }),
      nextCookies(),
    ],
  });
}

let cachedAuth: ReturnType<typeof createAuth> | null = null;

export function getAuth() {
  if (!cachedAuth) {
    cachedAuth = createAuth();
  }
  return cachedAuth;
}

export async function getCurrentSession(headers: Headers) {
  const auth = getAuth();
  return auth.api.getSession({ headers });
}

export async function safeGetCurrentSession(headers: Headers): Promise<
  | { ok: true; session: Awaited<ReturnType<typeof getCurrentSession>> }
  | { ok: false; unavailable: true }
> {
  if (!isAuthBackendConfigured()) {
    return { ok: false, unavailable: true };
  }
  try {
    const session = await getCurrentSession(headers);
    return { ok: true, session };
  } catch (err) {
    console.error(
      "[auth] Session lookup failed:",
      err instanceof Error ? err.message : "unknown"
    );
    return { ok: false, unavailable: true };
  }
}
