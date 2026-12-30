CREATE TABLE IF NOT EXISTS "ask_usage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"input_tokens" integer NOT NULL,
	"output_tokens" integer NOT NULL,
	"estimated_usd" double precision NOT NULL,
	"model" text NOT NULL,
	"tool_call_count" integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "ask_usage_created_at_idx" ON "ask_usage" USING btree ("created_at");