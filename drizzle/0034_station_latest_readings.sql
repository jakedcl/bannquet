CREATE TABLE IF NOT EXISTS "station_latest_readings" (
	"source" text NOT NULL,
	"station_id" text NOT NULL,
	"reading" jsonb NOT NULL,
	"observed_at" timestamp with time zone NOT NULL,
	"saved_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "station_latest_readings_source_station_id_pk" PRIMARY KEY("source","station_id")
);
