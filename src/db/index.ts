import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { Pool as NeonPool } from "@neondatabase/serverless";
import { Pool as PgPool } from "pg";
import * as schema from "./schema";

type AppDb = ReturnType<typeof drizzlePg<typeof schema>>;

let cachedDb: AppDb | null = null;
let cachedPgPool: PgPool | null = null;
let cachedNeonPool: NeonPool | null = null;

function isNeonUrl(url: string): boolean {
  return /neon\.tech|neon\.build/i.test(url);
}

/**
 * Lazily initializes Drizzle against Neon Serverless WebSocket Pool (production,
 * supporting full interactive SQL transactions) or standard node-postgres Pool
 * (local Postgres / portable Docker deployments). Self-sign never imports or
 * invokes this module so self-sign creates zero DB connections or rows.
 */
export function getDb(): AppDb {
  if (cachedDb) return cachedDb;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured");
  }

  if (isNeonUrl(url) && process.env.DB_DRIVER !== "pg") {
    cachedNeonPool = new NeonPool({ connectionString: url });
    cachedDb = drizzleNeon(cachedNeonPool, { schema }) as unknown as AppDb;
    return cachedDb;
  }

  cachedPgPool = new PgPool({
    connectionString: url,
    max: 10,
  });
  cachedDb = drizzlePg(cachedPgPool, { schema });
  return cachedDb;
}

export async function closeDb(): Promise<void> {
  if (cachedNeonPool) {
    await cachedNeonPool.end();
    cachedNeonPool = null;
  }
  if (cachedPgPool) {
    await cachedPgPool.end();
    cachedPgPool = null;
  }
  cachedDb = null;
}

export { schema };
