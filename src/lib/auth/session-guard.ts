import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeGetCurrentSession } from "@/lib/auth";
import { getDb } from "@/db";
import { blockedDomains, users } from "@/db/schema";
import { extractEmailDomain } from "@/lib/security/message";
import { SITE_CONFIG } from "@/config/site";
import { isEnabledLocale } from "@/lib/i18n/locales";
import { sanitizeSameOriginNext } from "@/lib/env";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  suspendedAt: Date | null;
}

export async function requireAuthenticatedUser(
  request: Request,
  options: { requireVerifiedEmail?: boolean } = {}
): Promise<
  | { ok: true; user: AuthenticatedUser }
  | { ok: false; response: NextResponse }
> {
  const sessionRes = await safeGetCurrentSession(request.headers);
  if (!sessionRes.ok) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "SERVICE_UNAVAILABLE" },
        { status: 503 }
      ),
    };
  }

  const session = sessionRes.session;
  if (!session?.user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }),
    };
  }

  try {
    const db = getDb();
    const [userRow] = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        emailVerified: users.emailVerified,
        suspendedAt: users.suspendedAt,
      })
      .from(users)
      .where(eq(users.id, session.user.id))
      .limit(1);

    if (!userRow) {
      return {
        ok: false,
        response: NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }),
      };
    }

    if (userRow.suspendedAt) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "ACCOUNT_SUSPENDED" },
          { status: 403 }
        ),
      };
    }

    const domain = extractEmailDomain(userRow.email);
    if (domain) {
      const [blocked] = await db
        .select({ domain: blockedDomains.domain })
        .from(blockedDomains)
        .where(eq(blockedDomains.domain, domain))
        .limit(1);
      if (blocked) {
        return {
          ok: false,
          response: NextResponse.json(
            { error: "DOMAIN_BLOCKED" },
            { status: 403 }
          ),
        };
      }
    }

    if (options.requireVerifiedEmail && !userRow.emailVerified) {
      return {
        ok: false,
        response: NextResponse.json(
          { error: "EMAIL_NOT_VERIFIED" },
          { status: 403 }
        ),
      };
    }

    return { ok: true, user: userRow };
  } catch (err) {
    console.error(
      "[auth] Database lookup failed:",
      err instanceof Error ? err.message : "unknown"
    );
    return {
      ok: false,
      response: NextResponse.json(
        { error: "SERVICE_UNAVAILABLE" },
        { status: 503 }
      ),
    };
  }
}

/**
 * Server-component guard for private pages (/dashboard, /admin, etc.).
 * - Unauthenticated visitors are redirected to `/<locale>/login?next=...`
 *   using a strictly validated same-origin `next` path.
 * - If the backend database/auth service is unavailable, returns `{ status: "unavailable" }`
 *   so the page can render a clean "Service temporarily unavailable" state instead of 500.
 */
export async function requireServerPageSession(
  currentPath: string
): Promise<{ status: "authenticated" } | { status: "unavailable" }> {
  const hdrs = await headers();
  const sessionRes = await safeGetCurrentSession(hdrs);

  if (!sessionRes.ok) {
    return { status: "unavailable" };
  }

  if (!sessionRes.session?.user) {
    const cookieStore = await cookies();
    const cookieLocale =
      cookieStore.get(SITE_CONFIG.localeCookieName)?.value ||
      cookieStore.get(SITE_CONFIG.legacyLocaleCookieName)?.value;
    const locale = isEnabledLocale(cookieLocale)
      ? cookieLocale
      : SITE_CONFIG.defaultLocale;
    const safeNext = sanitizeSameOriginNext(currentPath, "/dashboard");
    redirect(`/${locale}/login?next=${encodeURIComponent(safeNext)}`);
  }

  return { status: "authenticated" };
}
