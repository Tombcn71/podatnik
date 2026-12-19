CREATE TABLE "zaken" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"soort" text NOT NULL,
	"velden_enc" text,
	"onzeker" jsonb,
	"brief" text,
	"waarschuwingen" jsonb,
	"paginas" jsonb,
	"toestemming" jsonb,
	"approved_by" text,
	"approved_at" timestamp with time zone,
	"status" text DEFAULT 'controle' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "zaken" ADD CONSTRAINT "zaken_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;