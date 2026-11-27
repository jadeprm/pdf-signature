import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getAuth } from "@/lib/auth";
import { getDb } from "@/db";
import { blockedDomains, users } from "@/db/schema";
import { extractEmailDomain } from "@/lib/security/message";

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
  const session = await getAuth().api.getSession({ headers: request.headers });
  if (!session?.user) {
    return {
      ok: false,
      response: NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 }),
    };
  }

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
      response: NextResponse.json({ error: "ACCOUNT_SUSPENDED" }, { status: 403 }),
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
        response: NextResponse.json({ error: "DOMAIN_BLOCKED" }, { status: 403 }),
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
}
