ALTER TABLE "dossiers" ADD COLUMN "approved_by" text;--> statement-breakpoint
ALTER TABLE "dossiers" ADD COLUMN "approved_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "jaaropgaven" ADD COLUMN "uitgelezen_enc" text;