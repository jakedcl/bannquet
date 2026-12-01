CREATE TABLE IF NOT EXISTS "usgs_flow_median_snapshots" (
	"month" smallint NOT NULL,
	"day" smallint NOT NULL,
	"medians" jsonb NOT NULL,
	"refreshed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "usgs_flow_median_snapshots_month_day_pk" PRIMARY KEY("month","day")
);