-- No pin has kind summit on production or preview (checked 2026-12-10); this relabel is a safeguard for any database that does.
UPDATE "pins" SET "kind" = 'view' WHERE "kind" = 'summit';--> statement-breakpoint
ALTER TABLE "pins" ALTER COLUMN "kind" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "pins" ALTER COLUMN "kind" SET DEFAULT 'other'::text;--> statement-breakpoint
DROP TYPE "public"."pin_kind";--> statement-breakpoint
CREATE TYPE "public"."pin_kind" AS ENUM('trailhead', 'camp', 'water', 'view', 'hazard', 'put_in', 'parking', 'crag', 'other');--> statement-breakpoint
ALTER TABLE "pins" ALTER COLUMN "kind" SET DEFAULT 'other'::"public"."pin_kind";--> statement-breakpoint
ALTER TABLE "pins" ALTER COLUMN "kind" SET DATA TYPE "public"."pin_kind" USING "kind"::"public"."pin_kind";