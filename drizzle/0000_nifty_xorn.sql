CREATE TABLE "abuse_reports" (
	"id" text PRIMARY KEY NOT NULL,
	"document_id" text,
	"sender_user_id" text,
	"sender_email" varchar(320),
	"reporter_email" varchar(320),
	"reason" varchar(1000) NOT NULL,
	"status" text DEFAULT 'open' NOT NULL,
	"ip" "inet",
	"user_agent" varchar(200),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "abuse_reports_status_check" CHECK ("abuse_reports"."status" IN ('open','reviewed','dismissed')),
	CONSTRAINT "abuse_reports_ua_len_check" CHECK ("abuse_reports"."user_agent" IS NULL OR char_length("abuse_reports"."user_agent") <= 200)
);
--> statement-breakpoint
CREATE TABLE "accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" varchar(255) NOT NULL,
	"provider_id" varchar(64) NOT NULL,
	"user_id" text NOT NULL,
	"access_token" varchar(4096),
	"refresh_token" varchar(4096),
	"id_token" varchar(4096),
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" varchar(500),
	"password" varchar(255),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_events" (
	"id" text PRIMARY KEY NOT NULL,
	"document_id" text NOT NULL,
	"recipient_id" text,
	"event_type" text NOT NULL,
	"actor_email" varchar(320),
	"ip" "inet",
	"user_agent" varchar(200),
	"meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "audit_events_type_check" CHECK ("audit_events"."event_type" IN ('created','sent','viewed','otp_verified','signed','approved','declined','completed','voided','resent','recipient_edited','reminder_sent','expired')),
	CONSTRAINT "audit_events_meta_size_check" CHECK (octet_length("audit_events"."meta"::text) <= 1024),
	CONSTRAINT "audit_events_ua_len_check" CHECK ("audit_events"."user_agent" IS NULL OR char_length("audit_events"."user_agent") <= 200)
);
--> statement-breakpoint
CREATE TABLE "audit_summaries" (
	"document_id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"title" varchar(200) NOT NULL,
	"final_status" text NOT NULL,
	"original_sha256" varchar(64) NOT NULL,
	"final_sha256" varchar(64),
	"recipient_count" integer NOT NULL,
	"summary" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"archived_at" timestamp with time zone DEFAULT now() NOT NULL,
	"purge_after" timestamp with time zone NOT NULL,
	CONSTRAINT "audit_summaries_status_check" CHECK ("audit_summaries"."final_status" IN ('draft','completed','declined','expired','voided')),
	CONSTRAINT "audit_summaries_json_size_check" CHECK (octet_length("audit_summaries"."summary"::text) <= 2048)
);
--> statement-breakpoint
CREATE TABLE "blocked_domains" (
	"domain" varchar(255) PRIMARY KEY NOT NULL,
	"reason" varchar(500),
	"blocked_by" varchar(320),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "documents" (
	"id" text PRIMARY KEY NOT NULL,
	"owner_id" text NOT NULL,
	"title" varchar(200) NOT NULL,
	"message" varchar(1000) DEFAULT '' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"order_mode" text DEFAULT 'parallel' NOT NULL,
	"original_key" varchar(512) NOT NULL,
	"original_size_bytes" integer NOT NULL,
	"original_sha256" varchar(64) NOT NULL,
	"final_key" varchar(512),
	"final_size_bytes" integer,
	"final_sha256" varchar(64),
	"page_count" integer NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"reminder_mode" text DEFAULT 'off' NOT NULL,
	"last_reminder_at" timestamp with time zone,
	"deletion_warned_at" timestamp with time zone,
	"require_otp" boolean DEFAULT false NOT NULL,
	"completed_at" timestamp with time zone,
	"declined_at" timestamp with time zone,
	"voided_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "documents_status_check" CHECK ("documents"."status" IN ('draft','sent','in_progress','completed','declined','expired','voided')),
	CONSTRAINT "documents_order_mode_check" CHECK ("documents"."order_mode" IN ('parallel','sequential')),
	CONSTRAINT "documents_reminder_mode_check" CHECK ("documents"."reminder_mode" IN ('off','every_3_days')),
	CONSTRAINT "documents_message_len_check" CHECK (char_length("documents"."message") <= 1000)
);
--> statement-breakpoint
CREATE TABLE "fields" (
	"id" text PRIMARY KEY NOT NULL,
	"document_id" text NOT NULL,
	"recipient_id" text NOT NULL,
	"kind" text NOT NULL,
	"page" integer NOT NULL,
	"x" real NOT NULL,
	"y" real NOT NULL,
	"w" real NOT NULL,
	"h" real NOT NULL,
	"required" boolean DEFAULT true NOT NULL,
	"date_format" text,
	"value_text" varchar(1000),
	"value_key" varchar(512),
	"value_size_bytes" integer,
	"value_sha256" varchar(64),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "fields_kind_check" CHECK ("fields"."kind" IN ('signature','initials','name','date','text','checkbox')),
	CONSTRAINT "fields_date_format_check" CHECK ("fields"."date_format" IS NULL OR "fields"."date_format" IN ('th','iso')),
	CONSTRAINT "fields_value_no_data_url" CHECK ("fields"."value_text" IS NULL OR ("fields"."value_text" NOT LIKE 'data:%' AND char_length("fields"."value_text") <= 1000))
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" varchar(255) PRIMARY KEY NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	"window_start" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipients" (
	"id" text PRIMARY KEY NOT NULL,
	"document_id" text NOT NULL,
	"name" varchar(200) NOT NULL,
	"email" varchar(320) NOT NULL,
	"role" text NOT NULL,
	"signing_order" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"token_hash" varchar(64),
	"otp_hash" varchar(64),
	"otp_expires_at" timestamp with time zone,
	"otp_verified_at" timestamp with time zone,
	"reminders_disabled" boolean DEFAULT false NOT NULL,
	"viewed_at" timestamp with time zone,
	"acted_at" timestamp with time zone,
	"decline_reason" varchar(500),
	"ip" "inet",
	"user_agent" varchar(200),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "recipients_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "recipients_role_check" CHECK ("recipients"."role" IN ('signer','approver','cc')),
	CONSTRAINT "recipients_status_check" CHECK ("recipients"."status" IN ('pending','sent','viewed','signed','approved','declined')),
	CONSTRAINT "recipients_ua_len_check" CHECK ("recipients"."user_agent" IS NULL OR char_length("recipients"."user_agent") <= 200)
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" varchar(255) NOT NULL,
	"ip_address" varchar(64),
	"user_agent" varchar(200),
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sessions_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" text PRIMARY KEY NOT NULL,
	"name" varchar(200) NOT NULL,
	"email" varchar(320) NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" varchar(500),
	"suspended_at" timestamp with time zone,
	"abuse_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_image_no_data_url" CHECK ("users"."image" IS NULL OR ("users"."image" NOT LIKE 'data:%' AND char_length("users"."image") <= 500))
);
--> statement-breakpoint
CREATE TABLE "verifications" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" varchar(320) NOT NULL,
	"value" varchar(2048) NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_events" ADD CONSTRAINT "audit_events_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "documents" ADD CONSTRAINT "documents_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fields" ADD CONSTRAINT "fields_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fields" ADD CONSTRAINT "fields_recipient_id_recipients_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."recipients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipients" ADD CONSTRAINT "recipients_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "audit_events_document_id_idx" ON "audit_events" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "audit_summaries_purge_after_idx" ON "audit_summaries" USING btree ("purge_after");--> statement-breakpoint
CREATE INDEX "documents_owner_status_idx" ON "documents" USING btree ("owner_id","status");--> statement-breakpoint
CREATE INDEX "documents_expires_at_idx" ON "documents" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "fields_document_id_idx" ON "fields" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "rate_limits_expires_at_idx" ON "rate_limits" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "recipients_token_hash_idx" ON "recipients" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "recipients_document_id_idx" ON "recipients" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "sessions_expires_at_idx" ON "sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "verifications_expires_at_idx" ON "verifications" USING btree ("expires_at");