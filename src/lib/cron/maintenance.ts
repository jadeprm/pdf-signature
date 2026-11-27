import * as React from "react";
import { and, eq, inArray, isNotNull, lte, or, sql } from "drizzle-orm";
import { SITE_CONFIG } from "@/config/site";
import { getDb } from "@/db";
import {
  auditSummaries,
  documents,
  fields,
  rateLimits,
  recipients,
  sessions,
  users,
  verifications,
} from "@/db/schema";
import { deleteObjects } from "@/lib/storage/r2";
import { sendTransactionalEmail } from "@/lib/email/transport";
import {
  ActionInviteEmail,
  DeletionWarningEmail,
} from "@/lib/email/templates/WorkflowEmails";
import { generateRecipientToken } from "@/lib/security/tokens";
import { formatThaiDate } from "@/lib/pdf/dates";

export interface MaintenanceSummary {
  rateLimitsDeleted: number;
  sessionsDeleted: number;
  verificationsDeleted: number;
  expiredOtpsCleared: number;
  expiredDocsMarked: number;
  remindersSent: number;
  deletionWarningsSent: number;
  documentsPurged: number;
  r2ObjectsDeleted: number;
  auditSummariesPurged: number;
  dbSizeBytes: number;
  dbSizeLimitBytes: number;
  dbUsageRatio: number;
  dbSizeWarning: boolean;
}

/**
 * Daily scheduled maintenance job implementing both Section 4 retention rules
 * and Section 10 hard database budget cleanup rules.
 */
export async function runDailyMaintenance(
  now = new Date(),
  origin = SITE_CONFIG.siteUrl
): Promise<MaintenanceSummary> {
  const db = getDb();

  // 1. Delete rate_limits older than 48h
  const rlCutoff = new Date(
    now.getTime() - SITE_CONFIG.rateLimitRetentionHours * 60 * 60 * 1000
  );
  const rlDeleted = await db
    .delete(rateLimits)
    .where(lte(rateLimits.expiresAt, rlCutoff))
    .returning({ key: rateLimits.key });

  // 2. Delete expired sessions, verification tokens / magic links, and expired recipient OTPs
  const sesDeleted = await db
    .delete(sessions)
    .where(lte(sessions.expiresAt, now))
    .returning({ id: sessions.id });

  const verDeleted = await db
    .delete(verifications)
    .where(lte(verifications.expiresAt, now))
    .returning({ id: verifications.id });

  const otpCleared = await db
    .update(recipients)
    .set({ otpHash: null, otpExpiresAt: null })
    .where(
      and(isNotNull(recipients.otpHash), lte(recipients.otpExpiresAt, now))
    )
    .returning({ id: recipients.id });

  // 3. Mark expired active documents and clear all recipient token_hash values on closed/expired docs
  const expiringDocs = await db
    .select({ id: documents.id })
    .from(documents)
    .where(
      and(
        inArray(documents.status, ["sent", "in_progress"]),
        lte(documents.expiresAt, now)
      )
    );

  if (expiringDocs.length > 0) {
    const ids = expiringDocs.map((d) => d.id);
    await db
      .update(documents)
      .set({ status: "expired", updatedAt: now })
      .where(inArray(documents.id, ids));
    await db
      .update(recipients)
      .set({ tokenHash: null, otpHash: null })
      .where(inArray(recipients.documentId, ids));
  }

  // Belt-and-suspenders: clear token_hash for any recipient who already acted
  await db
    .update(recipients)
    .set({ tokenHash: null })
    .where(
      and(
        isNotNull(recipients.tokenHash),
        inArray(recipients.status, ["signed", "approved", "declined"])
      )
    );

  // 4. Send 3-day reminders (respecting remindersDisabled)
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
  const reminderDocs = await db
    .select()
    .from(documents)
    .where(
      and(
        inArray(documents.status, ["sent", "in_progress"]),
        eq(documents.reminderMode, "every_3_days"),
        or(
          sql`${documents.lastReminderAt} IS NULL AND ${documents.createdAt} <= ${threeDaysAgo}`,
          lte(documents.lastReminderAt, threeDaysAgo)
        )
      )
    );

  let remindersSent = 0;
  for (const doc of reminderDocs) {
    const [owner] = await db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, doc.ownerId))
      .limit(1);
    const activeRecs = await db
      .select()
      .from(recipients)
      .where(
        and(
          eq(recipients.documentId, doc.id),
          inArray(recipients.status, ["sent", "viewed"]),
          eq(recipients.remindersDisabled, false)
        )
      );

    for (const rec of activeRecs) {
      // Rotate token cleanly so email carries a live link without ever storing plaintext
      const { token, tokenHash } = generateRecipientToken();
      await db
        .update(recipients)
        .set({ tokenHash })
        .where(eq(recipients.id, rec.id));
      const actionUrl = `${origin}/s/${token}`;
      await sendTransactionalEmail({
        to: rec.email,
        subject: `${SITE_CONFIG.brandName}: แจ้งเตือนลงนามเอกสาร "${doc.title}"`,
        react: React.createElement(ActionInviteEmail, {
          kind: "reminder",
          recipientName: rec.name,
          senderEmail: owner?.email || "",
          documentTitle: doc.title,
          actionUrl,
          expiresLabel: formatThaiDate(doc.expiresAt),
          abuseUrl: `${actionUrl}?report=1`,
          unsubscribeUrl: `${origin}/api/sign/${token}/unsubscribe`,
        }),
      });
      remindersSent++;
    }

    await db
      .update(documents)
      .set({ lastReminderAt: now })
      .where(eq(documents.id, doc.id));
  }

  // 5. 3-day pre-deletion warnings & 6. Retention purge
  const completedCutoff = new Date(
    now.getTime() - SITE_CONFIG.completedRetentionDays * 24 * 60 * 60 * 1000
  );
  const completedWarnCutoff = new Date(
    now.getTime() -
      (SITE_CONFIG.completedRetentionDays - SITE_CONFIG.preDeletionWarningDays) *
        24 *
        60 *
        60 *
        1000
  );
  const draftCutoff = new Date(
    now.getTime() - SITE_CONFIG.draftExpiredRetentionDays * 24 * 60 * 60 * 1000
  );
  const draftWarnCutoff = new Date(
    now.getTime() -
      (SITE_CONFIG.draftExpiredRetentionDays -
        SITE_CONFIG.preDeletionWarningDays) *
        24 *
        60 *
        60 *
        1000
  );

  // Send 3-day deletion warnings
  const warnCandidates = await db
    .select()
    .from(documents)
    .where(
      and(
        sql`${documents.deletionWarnedAt} IS NULL`,
        or(
          and(
            inArray(documents.status, ["completed", "declined"]),
            lte(documents.updatedAt, completedWarnCutoff)
          ),
          and(
            inArray(documents.status, ["draft", "expired", "voided"]),
            lte(documents.updatedAt, draftWarnCutoff)
          )
        )
      )
    );

  let deletionWarningsSent = 0;
  for (const doc of warnCandidates) {
    const [owner] = await db
      .select({ email: users.email })
      .from(users)
      .where(eq(users.id, doc.ownerId))
      .limit(1);
    if (owner?.email) {
      const deleteDate = new Date(
        now.getTime() + SITE_CONFIG.preDeletionWarningDays * 24 * 60 * 60 * 1000
      );
      await sendTransactionalEmail({
        to: owner.email,
        subject: `${SITE_CONFIG.brandName}: เอกสาร "${doc.title}" จะถูกลบในอีก 3 วัน`,
        react: React.createElement(DeletionWarningEmail, {
          senderEmail: owner.email,
          documentTitle: doc.title,
          deleteDateLabel: formatThaiDate(deleteDate),
          dashboardUrl: `${origin}/dashboard/${doc.id}`,
        }),
      });
      deletionWarningsSent++;
    }
    await db
      .update(documents)
      .set({ deletionWarnedAt: now })
      .where(eq(documents.id, doc.id));
  }

  // Purge documents past retention: delete R2 objects FIRST, write 1 compact audit_summaries row, delete document rows
  const purgeDocs = await db
    .select()
    .from(documents)
    .where(
      or(
        and(
          inArray(documents.status, ["completed", "declined"]),
          lte(documents.updatedAt, completedCutoff)
        ),
        and(
          inArray(documents.status, ["draft", "expired", "voided"]),
          lte(documents.updatedAt, draftCutoff)
        )
      )
    );

  let r2ObjectsDeleted = 0;
  let documentsPurged = 0;
  const purgeAfter = new Date(
    now.getTime() + SITE_CONFIG.auditSummaryRetentionDays * 24 * 60 * 60 * 1000
  );

  for (const doc of purgeDocs) {
    const [docFields, docRecs] = await Promise.all([
      db
        .select({ valueKey: fields.valueKey })
        .from(fields)
        .where(eq(fields.documentId, doc.id)),
      db
        .select({
          email: recipients.email,
          role: recipients.role,
          status: recipients.status,
          actedAt: recipients.actedAt,
        })
        .from(recipients)
        .where(eq(recipients.documentId, doc.id)),
    ]);

    const keys = [
      doc.originalKey,
      ...(doc.finalKey ? [doc.finalKey] : []),
      ...docFields.map((f) => f.valueKey).filter((k): k is string => Boolean(k)),
    ];

    // Step A: delete R2 objects first
    await deleteObjects(keys);
    r2ObjectsDeleted += keys.length;

    // Step B: keep 1 compact audit summary row for 1 year, then delete live document/recipients/fields/audit_events
    const compactSummary = {
      p: docRecs.slice(0, 10).map((r) => ({
        e: r.email.slice(0, 80),
        r: r.role,
        s: r.status,
        t: r.actedAt ? r.actedAt.toISOString() : null,
      })),
    };

    const finalStatus = (
      ["draft", "completed", "declined", "expired", "voided"].includes(
        doc.status
      )
        ? doc.status
        : "expired"
    ) as "draft" | "completed" | "declined" | "expired" | "voided";

    await db.transaction(async (tx) => {
      await tx
        .insert(auditSummaries)
        .values({
          documentId: doc.id,
          ownerId: doc.ownerId,
          title: doc.title,
          finalStatus,
          originalSha256: doc.originalSha256,
          finalSha256: doc.finalSha256,
          recipientCount: docRecs.length,
          summary: compactSummary,
          archivedAt: now,
          purgeAfter,
        })
        .onConflictDoNothing();

      await tx.delete(documents).where(eq(documents.id, doc.id));
    });
    documentsPurged++;
  }

  // 7. Delete audit_summaries older than 1 year
  const summariesPurged = await db
    .delete(auditSummaries)
    .where(lte(auditSummaries.purgeAfter, now))
    .returning({ id: auditSummaries.documentId });

  // 8. Check DB size against DB_SIZE_LIMIT_MB (70% warning)
  const sizeRes = await db.execute(
    sql`SELECT pg_database_size(current_database())::bigint AS bytes`
  );
  const dbSizeBytes = Number(
    (sizeRes.rows?.[0] as { bytes?: string | number } | undefined)?.bytes ?? 0
  );
  const dbSizeLimitBytes = SITE_CONFIG.dbSizeLimitMb * 1024 * 1024;
  const dbUsageRatio = dbSizeLimitBytes > 0 ? dbSizeBytes / dbSizeLimitBytes : 0;
  const dbSizeWarning = dbUsageRatio >= SITE_CONFIG.dbSizeWarnRatio;

  if (dbSizeWarning) {
    console.warn(
      `[DB_SIZE_WARNING] Database size ${(dbSizeBytes / 1048576).toFixed(2)} MB reached ${(dbUsageRatio * 100).toFixed(1)}% of ${SITE_CONFIG.dbSizeLimitMb} MB limit`
    );
  }

  return {
    rateLimitsDeleted: rlDeleted.length,
    sessionsDeleted: sesDeleted.length,
    verificationsDeleted: verDeleted.length,
    expiredOtpsCleared: otpCleared.length,
    expiredDocsMarked: expiringDocs.length,
    remindersSent,
    deletionWarningsSent,
    documentsPurged,
    r2ObjectsDeleted,
    auditSummariesPurged: summariesPurged.length,
    dbSizeBytes,
    dbSizeLimitBytes,
    dbUsageRatio,
    dbSizeWarning,
  };
}
