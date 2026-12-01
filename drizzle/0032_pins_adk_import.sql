ALTER TYPE "pin_kind" ADD VALUE IF NOT EXISTS 'parking';
--> statement-breakpoint
ALTER TABLE "pins" ADD COLUMN IF NOT EXISTS "source" text;
--> statement-breakpoint
ALTER TABLE "pins" ADD COLUMN IF NOT EXISTS "external_id" text;
--> statement-breakpoint
ALTER TABLE "pins" ADD COLUMN IF NOT EXISTS "import_type" text;
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "pins_import_dedupe_idx" ON "pins" ("source", "external_id") WHERE "source" IS NOT NULL AND "external_id" IS NOT NULL;