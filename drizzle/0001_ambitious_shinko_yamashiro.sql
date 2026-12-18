CREATE TABLE "regelingen" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"soort" text NOT NULL,
	"bedrag" integer NOT NULL,
	"termijnen" integer NOT NULL,
	"referentie" text,
	"status" text DEFAULT 'concept' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "dossiers" ADD COLUMN "intake" jsonb;--> statement-breakpoint
ALTER TABLE "regelingen" ADD CONSTRAINT "regelingen_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;