CREATE TABLE "catalog_peak_pairs" (
	"peak_slug" text PRIMARY KEY NOT NULL,
	"place_id" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "catalog_station_feeds" (
	"id" text PRIMARY KEY NOT NULL,
	"source" text NOT NULL,
	"name" text NOT NULL,
	"tag" text NOT NULL,
	"state" text NOT NULL,
	"elevation_ft" integer,
	"feed_extra" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "catalog_station_locations" (
	"id" text PRIMARY KEY NOT NULL,
	"lat" double precision,
	"lng" double precision,
	"elevation_ft" integer,
	"basis" text,
	"approximate" boolean,
	"no_location_reason" text
);
--> statement-breakpoint
ALTER TABLE "catalog_webcams" ADD COLUMN "repo_fingerprint" text;--> statement-breakpoint
CREATE INDEX "catalog_station_feeds_state_idx" ON "catalog_station_feeds" USING btree ("state");