import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { requireAdminUser } from "@/lib/auth/admin-guard";

const schema = z.object({ suspend: z.boolean() });

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const authRes = await requireAdminUser(request);
  if (!authRes.ok) return authRes.response;

  const parsed = schema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const { id } = await context.params;
  const db = getDb();
  await db
    .update(users)
    .set({
      suspendedAt: parsed.data.suspend ? new Date() : null,
      updatedAt: new Date(),
    })
    .where(eq(users.id, id));

  return NextResponse.json({ ok: true });
}
