import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { neon } from "@neondatabase/serverless";
import { Pool } from "pg";
import * as schema from "./schema";

type AppDb = ReturnType<typeof drizzlePg<typeof schema>>;

let cachedDb: AppDb | null = null;
let cachedPool: Pool | null = null;

function isNeonUrl(url: string): boolean {
  return /neon\.tech|neon\.build/i.test(url);
}

/**
 * Lazily initializes Drizzle against Neon HTTP (production) or standard node-postgres
 * Pool (local Postgres / portable Docker deployments). Self-sign never imports or
 * invokes this module so self-sign creates zero DB connections or rows.
 */
export function getDb(): AppDb {
  if (cachedDb) return cachedDb;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not configured");
  }

  if (isNeonUrl(url) && process.env.DB_DRIVER !== "pg") {
    const sqlClient = neon(url);
    cachedDb = drizzleNeon(sqlClient, { schema }) as unknown as AppDb;
    return cachedDb;
  }

  cachedPool = new Pool({
    connectionString: url,
    max: 10,
  });
  cachedDb = drizzlePg(cachedPool, { schema });
  return cachedDb;
}

export async function closeDb(): Promise<void> {
  if (cachedPool) {
    await cachedPool.end();
    cachedPool = null;
  }
  cachedDb = null;
}

export { schema };
