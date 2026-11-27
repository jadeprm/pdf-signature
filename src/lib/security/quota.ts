import { and, gte, ne, eq, sql } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import { documents } from "@/db/schema";

export interface QuotaStatus {
  allowed: boolean;
  dailyUsed: number;
  dailyLimit: number;
  dailyRemaining: number;
  monthlyUsed: number;
  monthlyLimit: number;
  monthlyRemaining: number;
}

export function evaluateQuota(
  dailyUsed: number,
  monthlyUsed: number,
  limits = {
    dailyLimit: SITE_CONFIG.dailyDocLimit,
    monthlyLimit: SITE_CONFIG.monthlyDocLimit,
  }
): QuotaStatus {
  const dailyRemaining = Math.max(0, limits.dailyLimit - dailyUsed);
  const monthlyRemaining = Math.max(0, limits.monthlyLimit - monthlyUsed);
  return {
    allowed: dailyUsed < limits.dailyLimit && monthlyUsed < limits.monthlyLimit,
    dailyUsed,
    dailyLimit: limits.dailyLimit,
    dailyRemaining,
    monthlyUsed,
    monthlyLimit: limits.monthlyLimit,
    monthlyRemaining,
  };
}

/**
 * Counts sent (non-draft) documents by this owner in the last 24h and 30d.
 */
export async function getUserSendQuota(
  ownerId: string,
  now = new Date()
): Promise<QuotaStatus> {
  const db = getDb();
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [dayRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(documents)
    .where(
      and(
        eq(documents.ownerId, ownerId),
        ne(documents.status, "draft"),
        gte(documents.createdAt, dayAgo)
      )
    );

  const [monthRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(documents)
    .where(
      and(
        eq(documents.ownerId, ownerId),
        ne(documents.status, "draft"),
        gte(documents.createdAt, monthAgo)
      )
    );

  return evaluateQuota(dayRow?.count ?? 0, monthRow?.count ?? 0);
}
