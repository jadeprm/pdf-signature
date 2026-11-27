import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { blockedDomains } from "@/db/schema";
import { requireAdminUser } from "@/lib/auth/admin-guard";

const addSchema = z.object({
  domain: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(255)
    .regex(/^[a-z0-9.-]+\.[a-z]{2,}$/),
  reason: z.string().trim().max(500).optional(),
});

export async function POST(request: Request) {
  const authRes = await requireAdminUser(request);
  if (!authRes.ok) return authRes.response;

  const parsed = addSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_DOMAIN" }, { status: 400 });
  }

  const db = getDb();
  await db
    .insert(blockedDomains)
    .values({
      domain: parsed.data.domain,
      reason: parsed.data.reason || "Blocked by admin",
      blockedBy: authRes.user.email,
    })
    .onConflictDoNothing();

  return NextResponse.json({ ok: true }, { status: 201 });
}

export async function DELETE(request: Request) {
  const authRes = await requireAdminUser(request);
  if (!authRes.ok) return authRes.response;

  const domain = new URL(request.url).searchParams
    .get("domain")
    ?.trim()
    .toLowerCase();
  if (!domain) {
    return NextResponse.json({ error: "MISSING_DOMAIN" }, { status: 400 });
  }

  const db = getDb();
  await db.delete(blockedDomains).where(eq(blockedDomains.domain, domain));
  return NextResponse.json({ ok: true });
}
