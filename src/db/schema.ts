import {
  pgTable,
  text,
  varchar,
  boolean,
  integer,
  real,
  timestamp,
  inet,
  jsonb,
  index,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/**
 * HARD DATABASE BUDGET (Section 10):
 * - Metadata ONLY: zero bytea columns, zero base64/data URLs/signature PNGs.
 * - All binary files (PDFs, signature/initials PNGs) live in Cloudflare R2;
 *   Postgres stores object key, size_bytes, and sha256 only.
 * - user_agent <= 200 chars, IP as inet, audit meta <= 1 KB, message <= 1000 chars,
 *   enums as text with CHECK constraints, minimal targeted indexes.
 */

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: varchar("name", { length: 200 }).notNull(),
    email: varchar("email", { length: 320 }).notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: varchar("image", { length: 500 }),
    suspendedAt: timestamp("suspended_at", { withTimezone: true }),
    abuseCount: integer("abuse_count").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "users_image_no_data_url",
      sql`${t.image} IS NULL OR (${t.image} NOT LIKE 'data:%' AND char_length(${t.image}) <= 500)`
    ),
  ]
);

export const sessions = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: varchar("token", { length: 255 }).notNull().unique(),
    ipAddress: varchar("ip_address", { length: 64 }),
    userAgent: varchar("user_agent", { length: 200 }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("sessions_expires_at_idx").on(t.expiresAt)]
);

export const accounts = pgTable("accounts", {
  id: text("id").primaryKey(),
  accountId: varchar("account_id", { length: 255 }).notNull(),
  providerId: varchar("provider_id", { length: 64 }).notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  accessToken: varchar("access_token", { length: 4096 }),
  refreshToken: varchar("refresh_token", { length: 4096 }),
  idToken: varchar("id_token", { length: 4096 }),
  accessTokenExpiresAt: timestamp("access_token_expires_at", {
    withTimezone: true,
  }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", {
    withTimezone: true,
  }),
  scope: varchar("scope", { length: 500 }),
  password: varchar("password", { length: 255 }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const verifications = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: varchar("identifier", { length: 320 }).notNull(),
    value: varchar("value", { length: 2048 }).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("verifications_expires_at_idx").on(t.expiresAt)]
);

export const documents = pgTable(
  "documents",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: varchar("title", { length: 200 }).notNull(),
    message: varchar("message", { length: 1000 }).notNull().default(""),
    status: text("status").notNull().default("draft"),
    orderMode: text("order_mode").notNull().default("parallel"),
    originalKey: varchar("original_key", { length: 512 }).notNull(),
    originalSizeBytes: integer("original_size_bytes").notNull(),
    originalSha256: varchar("original_sha256", { length: 64 }).notNull(),
    finalKey: varchar("final_key", { length: 512 }),
    finalSizeBytes: integer("final_size_bytes"),
    finalSha256: varchar("final_sha256", { length: 64 }),
    pageCount: integer("page_count").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    reminderMode: text("reminder_mode").notNull().default("off"),
    lastReminderAt: timestamp("last_reminder_at", { withTimezone: true }),
    deletionWarnedAt: timestamp("deletion_warned_at", { withTimezone: true }),
    requireOtp: boolean("require_otp").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    declinedAt: timestamp("declined_at", { withTimezone: true }),
    voidedAt: timestamp("voided_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("documents_owner_status_idx").on(t.ownerId, t.status),
    index("documents_expires_at_idx").on(t.expiresAt),
    check(
      "documents_status_check",
      sql`${t.status} IN ('draft','sent','in_progress','completed','declined','expired','voided')`
    ),
    check(
      "documents_order_mode_check",
      sql`${t.orderMode} IN ('parallel','sequential')`
    ),
    check(
      "documents_reminder_mode_check",
      sql`${t.reminderMode} IN ('off','every_3_days')`
    ),
    check("documents_message_len_check", sql`char_length(${t.message}) <= 1000`),
  ]
);

export const recipients = pgTable(
  "recipients",
  {
    id: text("id").primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    name: varchar("name", { length: 200 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    role: text("role").notNull(),
    signingOrder: integer("signing_order").notNull().default(1),
    status: text("status").notNull().default("pending"),
    /** sha256(token) — cleared to NULL once recipient acts or document expires */
    tokenHash: varchar("token_hash", { length: 64 }).unique(),
    otpHash: varchar("otp_hash", { length: 64 }),
    otpExpiresAt: timestamp("otp_expires_at", { withTimezone: true }),
    otpVerifiedAt: timestamp("otp_verified_at", { withTimezone: true }),
    remindersDisabled: boolean("reminders_disabled").notNull().default(false),
    viewedAt: timestamp("viewed_at", { withTimezone: true }),
    actedAt: timestamp("acted_at", { withTimezone: true }),
    declineReason: varchar("decline_reason", { length: 500 }),
    ip: inet("ip"),
    userAgent: varchar("user_agent", { length: 200 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("recipients_token_hash_idx").on(t.tokenHash),
    index("recipients_document_id_idx").on(t.documentId),
    check("recipients_role_check", sql`${t.role} IN ('signer','approver','cc')`),
    check(
      "recipients_status_check",
      sql`${t.status} IN ('pending','sent','viewed','signed','approved','declined')`
    ),
    check(
      "recipients_ua_len_check",
      sql`${t.userAgent} IS NULL OR char_length(${t.userAgent}) <= 200`
    ),
  ]
);

export const fields = pgTable(
  "fields",
  {
    id: text("id").primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    recipientId: text("recipient_id")
      .notNull()
      .references(() => recipients.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    page: integer("page").notNull(),
    x: real("x").notNull(),
    y: real("y").notNull(),
    w: real("w").notNull(),
    h: real("h").notNull(),
    required: boolean("required").notNull().default(true),
    dateFormat: text("date_format"),
    numeralSystem: varchar("numeral_system", { length: 16 }),
    /** Optional short label for thumb print box or Japan 決裁欄 role caption */
    label: varchar("label", { length: 120 }),
    /** Optional group ID linking approval box groups or cross-page seal slices */
    groupId: varchar("group_id", { length: 64 }),
    /** Optional opacity 0.2..1.0 for seal/stamp overlays */
    opacity: real("opacity"),
    /** Plain text value for name/date/text/place/checkbox (<= 1000 chars, never data URLs) */
    valueText: varchar("value_text", { length: 1000 }),
    /** R2 object key for signature/initials/seal PNG (never inline bytes/base64) */
    valueKey: varchar("value_key", { length: 512 }),
    valueSizeBytes: integer("value_size_bytes"),
    valueSha256: varchar("value_sha256", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("fields_document_id_idx").on(t.documentId),
    check(
      "fields_kind_check",
      sql`${t.kind} IN ('signature','initials','name','date','text','checkbox','place','seal','thumb')`
    ),
    check(
      "fields_date_format_check",
      sql`${t.dateFormat} IS NULL OR ${t.dateFormat} IN ('th','iso','dmy_slash','dmy_dash','ymd_cjk','jp_reiwa','roc','kr_dot','indian_saka','hijri_umalqura','hijri_civil','cn_lunar','kr_dangi','bangla')`
    ),
    check(
      "fields_numeral_system_check",
      sql`${t.numeralSystem} IS NULL OR ${t.numeralSystem} IN ('latin','deva','beng','arabext')`
    ),
    check(
      "fields_opacity_check",
      sql`${t.opacity} IS NULL OR (${t.opacity} >= 0.2 AND ${t.opacity} <= 1.0)`
    ),
    check(
      "fields_value_no_data_url",
      sql`${t.valueText} IS NULL OR (${t.valueText} NOT LIKE 'data:%' AND char_length(${t.valueText}) <= 1000)`
    ),
  ]
);

export const auditEvents = pgTable(
  "audit_events",
  {
    id: text("id").primaryKey(),
    documentId: text("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    recipientId: text("recipient_id"),
    eventType: text("event_type").notNull(),
    actorEmail: varchar("actor_email", { length: 320 }),
    ip: inet("ip"),
    userAgent: varchar("user_agent", { length: 200 }),
    meta: jsonb("meta")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("audit_events_document_id_idx").on(t.documentId),
    check(
      "audit_events_type_check",
      sql`${t.eventType} IN ('created','sent','viewed','otp_verified','signed','approved','declined','completed','voided','resent','recipient_edited','reminder_sent','expired')`
    ),
    check(
      "audit_events_meta_size_check",
      sql`octet_length(${t.meta}::text) <= 1024`
    ),
    check(
      "audit_events_ua_len_check",
      sql`${t.userAgent} IS NULL OR char_length(${t.userAgent}) <= 200`
    ),
  ]
);

/**
 * Compact 1-row-per-document archive retained for 1 year after R2 files and
 * live document/recipient/field/audit_event rows are purged by the daily cron.
 */
export const auditSummaries = pgTable(
  "audit_summaries",
  {
    documentId: text("document_id").primaryKey(),
    ownerId: text("owner_id").notNull(),
    title: varchar("title", { length: 200 }).notNull(),
    finalStatus: text("final_status").notNull(),
    originalSha256: varchar("original_sha256", { length: 64 }).notNull(),
    finalSha256: varchar("final_sha256", { length: 64 }),
    recipientCount: integer("recipient_count").notNull(),
    summary: jsonb("summary")
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    archivedAt: timestamp("archived_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    purgeAfter: timestamp("purge_after", { withTimezone: true }).notNull(),
  },
  (t) => [
    index("audit_summaries_purge_after_idx").on(t.purgeAfter),
    check(
      "audit_summaries_status_check",
      sql`${t.finalStatus} IN ('draft','completed','declined','expired','voided')`
    ),
    check(
      "audit_summaries_json_size_check",
      sql`octet_length(${t.summary}::text) <= 2048`
    ),
  ]
);

export const abuseReports = pgTable(
  "abuse_reports",
  {
    id: text("id").primaryKey(),
    documentId: text("document_id"),
    senderUserId: text("sender_user_id"),
    senderEmail: varchar("sender_email", { length: 320 }),
    reporterEmail: varchar("reporter_email", { length: 320 }),
    reason: varchar("reason", { length: 1000 }).notNull(),
    status: text("status").notNull().default("open"),
    ip: inet("ip"),
    userAgent: varchar("user_agent", { length: 200 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "abuse_reports_status_check",
      sql`${t.status} IN ('open','reviewed','dismissed')`
    ),
    check(
      "abuse_reports_ua_len_check",
      sql`${t.userAgent} IS NULL OR char_length(${t.userAgent}) <= 200`
    ),
  ]
);

export const blockedDomains = pgTable("blocked_domains", {
  domain: varchar("domain", { length: 255 }).primaryKey(),
  reason: varchar("reason", { length: 500 }),
  blockedBy: varchar("blocked_by", { length: 320 }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const rateLimits = pgTable(
  "rate_limits",
  {
    key: varchar("key", { length: 255 }).primaryKey(),
    count: integer("count").notNull().default(1),
    windowStart: timestamp("window_start", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("rate_limits_expires_at_idx").on(t.expiresAt)]
);
