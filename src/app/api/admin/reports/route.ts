import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { abuseReports, blockedDomains, users } from "@/db/schema";
import { requireAdminUser } from "@/lib/auth/admin-guard";

export async function GET(request: Request) {
  const authRes = await requireAdminUser(request);
  if (!authRes.ok) return authRes.response;

  const db = getDb();
  const [reports, flaggedUsers, domains] = await Promise.all([
    db
      .select()
      .from(abuseReports)
      .orderBy(desc(abuseReports.createdAt))
      .limit(100),
    db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        abuseCount: users.abuseCount,
        suspendedAt: users.suspendedAt,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.abuseCount), desc(users.createdAt))
      .limit(50),
    db.select().from(blockedDomains).orderBy(desc(blockedDomains.createdAt)),
  ]);

  return NextResponse.json({ reports, users: flaggedUsers, blockedDomains: domains });
}

const patchSchema = z.object({
  id: z.string().min(1).max(64),
  status: z.enum(["open", "reviewed", "dismissed"]),
});

export async function PATCH(request: Request) {
  const authRes = await requireAdminUser(request);
  if (!authRes.ok) return authRes.response;

  const parsed = patchSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const db = getDb();
  await db
    .update(abuseReports)
    .set({ status: parsed.data.status })
    .where(eq(abuseReports.id, parsed.data.id));

  return NextResponse.json({ ok: true });
}
