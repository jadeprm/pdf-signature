import { NextResponse } from "next/server";
import {
  requireAuthenticatedUser,
  type AuthenticatedUser,
} from "./session-guard";

export function getAdminAllowlist(): Set<string> {
  const raw = process.env.ADMIN_EMAILS || "";
  return new Set(
    raw
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export async function requireAdminUser(
  request: Request
): Promise<
  | { ok: true; user: AuthenticatedUser }
  | { ok: false; response: NextResponse }
> {
  const authRes = await requireAuthenticatedUser(request, {
    requireVerifiedEmail: true,
  });
  if (!authRes.ok) return authRes;

  const allowlist = getAdminAllowlist();
  if (!allowlist.has(authRes.user.email.toLowerCase())) {
    return {
      ok: false,
      response: NextResponse.json({ error: "FORBIDDEN" }, { status: 403 }),
    };
  }

  return authRes;
}
