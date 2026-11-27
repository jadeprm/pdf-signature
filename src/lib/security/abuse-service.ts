import crypto from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import { abuseReports, documents, users } from "@/db/schema";
import { truncateUserAgent } from "./sanitize";

export async function submitAbuseReport(options: {
  documentId?: string | null;
  reporterEmail?: string | null;
  reason: string;
  ip: string | null;
  userAgent: string | null;
}): Promise<{ reportId: string; autoSuspended: boolean }> {
  const db = getDb();
  let senderUserId: string | null = null;
  let senderEmail: string | null = null;

  if (options.documentId) {
    const [doc] = await db
      .select({ ownerId: documents.ownerId })
      .from(documents)
      .where(eq(documents.id, options.documentId))
      .limit(1);
    if (doc) {
      senderUserId = doc.ownerId;
      const [owner] = await db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, doc.ownerId))
        .limit(1);
      senderEmail = owner?.email || null;
    }
  }

  const reportId = `ab_${crypto.randomBytes(8).toString("hex")}`;
  await db.insert(abuseReports).values({
    id: reportId,
    documentId: options.documentId || null,
    senderUserId,
    senderEmail,
    reporterEmail: options.reporterEmail?.trim().toLowerCase().slice(0, 320) || null,
    reason: options.reason.trim().slice(0, 1000),
    status: "open",
    ip: options.ip,
    userAgent: truncateUserAgent(options.userAgent),
  });

  let autoSuspended = false;
  if (senderUserId) {
    const [updated] = await db
      .update(users)
      .set({
        abuseCount: sql`${users.abuseCount} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(users.id, senderUserId))
      .returning({
        abuseCount: users.abuseCount,
        suspendedAt: users.suspendedAt,
      });

    if (
      updated &&
      updated.abuseCount >= SITE_CONFIG.autoSuspendAbuseReports &&
      !updated.suspendedAt
    ) {
      await db
        .update(users)
        .set({ suspendedAt: new Date(), updatedAt: new Date() })
        .where(eq(users.id, senderUserId));
      autoSuspended = true;
    }
  }

  return { reportId, autoSuspended };
}

export interface TableSizeStat {
  tableName: string;
  totalBytes: number;
  tableBytes: number;
  indexBytes: number;
  rowCount: number;
}

export interface AdminDbStats {
  dbSizeBytes: number;
  dbSizeLimitMb: number;
  dbSizeLimitBytes: number;
  usageRatio: number;
  warningThresholdReached: boolean;
  tables: TableSizeStat[];
}

/**
 * Section 10 — Database size monitoring for /admin/stats.
 * Queries pg_total_relation_size and exact row counts, logging a warning if
 * total DB size passes 70% of DB_SIZE_LIMIT_MB.
 */
export async function getAdminDbStats(): Promise<AdminDbStats> {
  const db = getDb();

  const dbSizeRes = await db.execute(
    sql`SELECT pg_database_size(current_database())::bigint AS bytes`
  );
  const dbSizeBytes = Number(
    (dbSizeRes.rows[0] as { bytes?: string | number } | undefined)?.bytes ?? 0
  );

  const tablesRes = await db.execute(sql`
    SELECT
      c.relname AS table_name,
      pg_total_relation_size(c.oid)::bigint AS total_bytes,
      pg_table_size(c.oid)::bigint AS table_bytes,
      pg_indexes_size(c.oid)::bigint AS index_bytes
    FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relkind = 'r'
    ORDER BY pg_total_relation_size(c.oid) DESC
  `);

  const tables: TableSizeStat[] = [];
  for (const row of tablesRes.rows as Array<{
    table_name: string;
    total_bytes: string | number;
    table_bytes: string | number;
    index_bytes: string | number;
  }>) {
    const safeIdent = row.table_name.replace(/[^a-z0-9_]/gi, "");
    const countRes = await db.execute(
      sql.raw(`SELECT count(*)::bigint AS cnt FROM "${safeIdent}"`)
    );
    const rowCount = Number(
      (countRes.rows[0] as { cnt?: string | number } | undefined)?.cnt ?? 0
    );
    tables.push({
      tableName: row.table_name,
      totalBytes: Number(row.total_bytes || 0),
      tableBytes: Number(row.table_bytes || 0),
      indexBytes: Number(row.index_bytes || 0),
      rowCount,
    });
  }

  const dbSizeLimitMb = SITE_CONFIG.dbSizeLimitMb;
  const dbSizeLimitBytes = dbSizeLimitMb * 1024 * 1024;
  const usageRatio = dbSizeLimitBytes > 0 ? dbSizeBytes / dbSizeLimitBytes : 0;
  const warningThresholdReached = usageRatio >= SITE_CONFIG.dbSizeWarnRatio;

  if (warningThresholdReached) {
    console.warn(
      `[DB_SIZE_WARNING] Postgres size ${(dbSizeBytes / 1048576).toFixed(2)} MB exceeded 70% of ${dbSizeLimitMb} MB (${(usageRatio * 100).toFixed(1)}%)`
    );
  }

  return {
    dbSizeBytes,
    dbSizeLimitMb,
    dbSizeLimitBytes,
    usageRatio,
    warningThresholdReached,
    tables,
  };
}
