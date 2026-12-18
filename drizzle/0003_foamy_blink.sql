CREATE TABLE "integrations" (
	"key" text PRIMARY KEY NOT NULL,
	"config_encrypted" text NOT NULL,
	"updated_by" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
