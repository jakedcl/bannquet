/**
 * Upsert normalized catalog rows built from repo configs (peak pairs, station feeds, station locations).
 * Idempotent — safe on every Vercel build when DATABASE_URL is set.
 */
import 'dotenv/config';
import { sql } from 'drizzle-orm';
import { catalogPeakPairs, catalogStationFeeds, catalogStationLocations } from '@/db/schema';
import { getDb, closeDb, isDatabaseConfigured } from '@/db';
import {
  buildPeakPairRows,
  buildStationFeedRows,
  buildStationLocationRows,
} from '@/lib/catalog/normalized-catalog-seed';

async function main() {
  if (!isDatabaseConfigured()) {
    console.log('catalog:sync-config-rows skipped (no DATABASE_URL)');
    return;
  }

  const db = getDb();
  const now = new Date();
  const pairRows = buildPeakPairRows();
  for (const row of pairRows) {
    await db
      .insert(catalogPeakPairs)
      .values(row)
      .onConflictDoUpdate({ target: catalogPeakPairs.peakSlug, set: { placeId: row.placeId } });
  }

  const feeds = buildStationFeedRows(now);
  const chunk = 200;
  for (let i = 0; i < feeds.length; i += chunk) {
    const slice = feeds.slice(i, i + chunk);
    await db
      .insert(catalogStationFeeds)
      .values(slice)
      .onConflictDoUpdate({
        target: catalogStationFeeds.id,
        set: {
          source: sql`excluded.source`,
          name: sql`excluded.name`,
          tag: sql`excluded.tag`,
          state: sql`excluded.state`,
          elevationFt: sql`excluded.elevation_ft`,
          feedExtra: sql`excluded.feed_extra`,
          updatedAt: now,
        },
      });
  }

  const locRows = buildStationLocationRows();
  for (const row of locRows) {
    await db
      .insert(catalogStationLocations)
      .values(row)
      .onConflictDoUpdate({
        target: catalogStationLocations.id,
        set: {
          lat: row.lat,
          lng: row.lng,
          elevationFt: row.elevationFt,
          basis: row.basis,
          approximate: row.approximate,
          noLocationReason: row.noLocationReason,
        },
      });
  }

  console.log(
    `catalog:sync-config-rows peak pairs ${pairRows.length}, station feeds ${feeds.length}, station locations ${locRows.length}`,
  );
  await closeDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});