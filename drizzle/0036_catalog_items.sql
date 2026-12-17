CREATE TABLE "catalog_items" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"region" text,
	"state" text,
	"lat" double precision,
	"lng" double precision,
	"elevation_ft" integer,
	"tags" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"href" text NOT NULL,
	"map_href" text,
	"source_id" text,
	"where" text,
	"meta" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"search_text" text NOT NULL,
	"search_vector" tsvector GENERATED ALWAYS AS (to_tsvector('english', coalesce("search_text", ''))) STORED,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "catalog_items_kind_idx" ON "catalog_items" USING btree ("kind");--> statement-breakpoint
CREATE INDEX "catalog_items_state_idx" ON "catalog_items" USING btree ("state");--> statement-breakpoint
CREATE INDEX "catalog_items_href_idx" ON "catalog_items" USING btree ("href");--> statement-breakpoint
CREATE INDEX "catalog_items_search_vector_idx" ON "catalog_items" USING gin ("search_vector");