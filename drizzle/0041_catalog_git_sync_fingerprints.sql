ALTER TABLE "catalog_blobs" ADD COLUMN "repo_fingerprint" text;--> statement-breakpoint
ALTER TABLE "catalog_entries" ADD COLUMN "repo_fingerprint" text;--> statement-breakpoint
ALTER TABLE "catalog_mountain_peaks" ADD COLUMN "repo_fingerprint" text;--> statement-breakpoint
ALTER TABLE "catalog_poi" ADD COLUMN "repo_fingerprint" text;