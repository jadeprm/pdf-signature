import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { magicLink } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import * as React from "react";
import { getDb, schema } from "@/db";
import { SITE_CONFIG } from "@/config/site";
import { sendTransactionalEmail } from "@/lib/email/transport";
import { MagicLinkEmail } from "@/lib/email/templates/WorkflowEmails";
import { truncateUserAgent } from "@/lib/security/sanitize";

function createAuth() {
  const db = getDb();
  const googleConfigured = Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );

  return betterAuth({
    appName: SITE_CONFIG.brandName,
    baseURL:
      process.env.BETTER_AUTH_URL ||
      process.env.NEXT_PUBLIC_SITE_URL ||
      "http://localhost:3000",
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
            subject: `${SITE_CONFIG.brandName} — ลิงก์เข้าสู่ระบบ / Sign-in link`,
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
