import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import {
  isDatabaseConfigured,
  isEmailBackendConfigured,
  isStorageBackendConfigured,
} from "@/lib/env";

export const dynamic = "force-dynamic";

async function probeDatabase(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  try {
    const db = getDb();
    await Promise.race([
      db.execute(sql`SELECT 1`),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("DB_HEALTH_TIMEOUT")), 3000)
      ),
    ]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Public health endpoint: returns only service availability booleans and zero secrets.
 */
export async function GET() {
  const db = await probeDatabase();
  const storage =
    isStorageBackendConfigured() ||
    process.env.NODE_ENV !== "production";
  const email =
    isEmailBackendConfigured() ||
    (process.env.NODE_ENV !== "production" &&
      process.env.EMAIL_TRANSPORT === "stub");

  const ok = db && storage && email;
  return NextResponse.json(
    { ok, db, storage, email },
    {
      status: ok ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
