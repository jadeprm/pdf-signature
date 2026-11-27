import { sql } from "drizzle-orm";
import { getDb } from "@/db";
import { rateLimits } from "@/db/schema";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  limit: number;
  resetAt: Date;
}

/**
 * Fixed-window Postgres rate limiter (no Redis).
 * Uses a single atomic INSERT ... ON CONFLICT DO UPDATE statement.
 */
export async function checkRateLimit(options: {
  scope: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
  now?: Date;
}): Promise<RateLimitResult> {
  const now = options.now ?? new Date();
  const windowMs = options.windowSeconds * 1000;
  const bucketStartMs = Math.floor(now.getTime() / windowMs) * windowMs;
  const windowStart = new Date(bucketStartMs);
  const resetAt = new Date(bucketStartMs + windowMs);
  const key = `${options.scope}:${options.identifier}:${bucketStartMs}`.slice(
    0,
    255
  );

  const db = getDb();
  const rows = await db
    .insert(rateLimits)
    .values({
      key,
      count: 1,
      windowStart,
      expiresAt: resetAt,
    })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`${rateLimits.count} + 1`,
      },
    })
    .returning({ count: rateLimits.count });

  const count = rows[0]?.count ?? 1;
  return {
    allowed: count <= options.limit,
    remaining: Math.max(0, options.limit - count),
    limit: options.limit,
    resetAt,
  };
}
