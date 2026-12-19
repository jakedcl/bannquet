-- Normalized catalog (places + entries + POI + mountain peaks). Replaces runtime use of flat catalog_items.
DROP TABLE IF EXISTS "catalog_items";--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "catalog_places" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"elevation_ft" integer,
	"state" text,
	"region" text,
	"terrain" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "catalog_places_state_idx" ON "catalog_places" USING btree ("state");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "catalog_places_name_idx" ON "catalog_places" USING btree ("name");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "catalog_entries" (
	"id" text PRIMARY KEY NOT NULL,
	"place_id" text,
	"kind" text NOT NULL,
	"slug" text,
	"name" text NOT NULL,
	"href" text NOT NULL,
	"map_href" text,
	"source_id" text,
	"tags" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"search_text" text NOT NULL,
	"search_vector" tsvector GENERATED ALWAYS AS (to_tsvector('english', coalesce("search_text", ''))) STORED,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "catalog_entries" DROP CONSTRAINT IF EXISTS "catalog_entries_place_id_catalog_places_id_fk";--> statement-breakpoint
ALTER TABLE "catalog_entries" ADD CONSTRAINT "catalog_entries_place_id_catalog_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."catalog_places"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "catalog_entries_kind_idx" ON "catalog_entries" USING btree ("kind");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "catalog_entries_place_idx" ON "catalog_entries" USING btree ("place_id");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "catalog_entries_href_idx" ON "catalog_entries" USING btree ("href");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "catalog_entries_search_vector_idx" ON "catalog_entries" USING gin ("search_vector");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "catalog_poi" (
	"place_id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"section_id" text NOT NULL,
	"section_title" text NOT NULL,
	"href" text NOT NULL,
	"state" text NOT NULL,
	"state_name" text NOT NULL,
	"lists" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"peak_href" text,
	"has_forecast" boolean DEFAULT false NOT NULL,
	"is_base" boolean DEFAULT false NOT NULL,
	"display_name" text
);
--> statement-breakpoint
ALTER TABLE "catalog_poi" DROP CONSTRAINT IF EXISTS "catalog_poi_place_id_catalog_places_id_fk";--> statement-breakpoint
ALTER TABLE "catalog_poi" ADD CONSTRAINT "catalog_poi_place_id_catalog_places_id_fk" FOREIGN KEY ("place_id") REFERENCES "public"."catalog_places"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "catalog_poi_kind_idx" ON "catalog_poi" USING btree ("kind");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "catalog_poi_state_idx" ON "catalog_poi" USING btree ("state");--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "catalog_mountain_peaks" (
	"mountain_place_id" text NOT NULL,
	"peak_slug" text NOT NULL,
	"list_id" text NOT NULL,
	"list_short" text NOT NULL,
	"list_name" text NOT NULL,
	CONSTRAINT "catalog_mountain_peaks_mountain_place_id_peak_slug_pk" PRIMARY KEY("mountain_place_id","peak_slug")
);
--> statement-breakpoint
ALTER TABLE "catalog_mountain_peaks" DROP CONSTRAINT IF EXISTS "catalog_mountain_peaks_mountain_place_id_catalog_places_id_fk";--> statement-breakpoint
ALTER TABLE "catalog_mountain_peaks" ADD CONSTRAINT "catalog_mountain_peaks_mountain_place_id_catalog_places_id_fk" FOREIGN KEY ("mountain_place_id") REFERENCES "public"."catalog_places"("id") ON DELETE cascade ON UPDATE no action;