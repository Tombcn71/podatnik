ALTER TABLE "jaaropgaven" ALTER COLUMN "werkgever" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "jaaropgaven" ALTER COLUMN "loon" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "jaaropgaven" ALTER COLUMN "loonheffing" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "jaaropgaven" ADD COLUMN "bestandsnaam" text;--> statement-breakpoint
ALTER TABLE "jaaropgaven" ADD COLUMN "content_type" text;--> statement-breakpoint
ALTER TABLE "jaaropgaven" ADD COLUMN "grootte" integer;