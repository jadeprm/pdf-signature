import crypto from "node:crypto";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { sessions, users } from "@/db/schema";

/**
 * Automated E2E test session helper ONLY.
 * Strictly disabled in production and requires ENABLE_DEV_AUTH=1.
 */
export async function POST(request: Request) {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.ENABLE_DEV_AUTH !== "1"
  ) {
    return NextResponse.json({ error: "NOT_FOUND" }, { status: 404 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    email?: string;
    name?: string;
  };
  const email = (body.email || "tester@example.com").trim().toLowerCase();
  const name = (body.name || "Test Sender").trim();

  const db = getDb();
  let [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, email))
    .limit(1);

  if (!user) {
    const id = `usr_${crypto.randomBytes(8).toString("hex")}`;
    [user] = await db
      .insert(users)
      .values({
        id,
        name,
        email,
        emailVerified: true,
      })
      .returning();
  }

  const token = crypto.randomBytes(24).toString("hex");
  const sessionId = `ses_${crypto.randomBytes(8).toString("hex")}`;
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

  await db.insert(sessions).values({
    id: sessionId,
    token,
    userId: user.id,
    expiresAt,
  });

  // Sign cookie value using Better Auth HMAC format or let auth.api verify
  const secret =
    process.env.BETTER_AUTH_SECRET ||
    "dev-only-better-auth-secret-change-in-production-32bytes";
  const sig = crypto
    .createHmac("sha256", secret)
    .update(token)
    .digest("base64");
  const signedCookie = `${token}.${sig}`;

  const res = NextResponse.json({ ok: true, userId: user.id, email: user.email });
  res.cookies.set("better-auth.session_token", signedCookie, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
  return res;
}
