ALTER TABLE "regelingen" ADD COLUMN "aanslag" jsonb;--> statement-breakpoint
ALTER TABLE "regelingen" ADD COLUMN "eerste_termijn" text;--> statement-breakpoint
ALTER TABLE "regelingen" ADD COLUMN "brief" text;--> statement-breakpoint
ALTER TABLE "regelingen" ADD COLUMN "waarschuwingen" jsonb;--> statement-breakpoint
ALTER TABLE "regelingen" ADD COLUMN "file_key" text;--> statement-breakpoint
ALTER TABLE "regelingen" ADD COLUMN "bestandsnaam" text;--> statement-breakpoint
ALTER TABLE "regelingen" ADD COLUMN "content_type" text;