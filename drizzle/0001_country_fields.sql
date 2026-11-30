ALTER TABLE "fields" DROP CONSTRAINT "fields_kind_check";--> statement-breakpoint
ALTER TABLE "fields" DROP CONSTRAINT "fields_date_format_check";--> statement-breakpoint
ALTER TABLE "fields" ADD COLUMN "numeral_system" varchar(16);--> statement-breakpoint
ALTER TABLE "fields" ADD COLUMN "label" varchar(120);--> statement-breakpoint
ALTER TABLE "fields" ADD COLUMN "group_id" varchar(64);--> statement-breakpoint
ALTER TABLE "fields" ADD COLUMN "opacity" real;--> statement-breakpoint
ALTER TABLE "fields" ADD CONSTRAINT "fields_numeral_system_check" CHECK ("fields"."numeral_system" IS NULL OR "fields"."numeral_system" IN ('latin','deva','beng','arabext'));--> statement-breakpoint
ALTER TABLE "fields" ADD CONSTRAINT "fields_opacity_check" CHECK ("fields"."opacity" IS NULL OR ("fields"."opacity" >= 0.2 AND "fields"."opacity" <= 1.0));--> statement-breakpoint
ALTER TABLE "fields" ADD CONSTRAINT "fields_kind_check" CHECK ("fields"."kind" IN ('signature','initials','name','date','text','checkbox','place','seal','thumb'));--> statement-breakpoint
ALTER TABLE "fields" ADD CONSTRAINT "fields_date_format_check" CHECK ("fields"."date_format" IS NULL OR "fields"."date_format" IN ('th','iso','dmy_slash','dmy_dash','ymd_cjk','jp_reiwa','roc','kr_dot','indian_saka','hijri_umalqura','hijri_civil','cn_lunar','kr_dangi','bangla'));