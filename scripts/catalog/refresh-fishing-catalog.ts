/**
 * Refresh freshwater board wire on catalog_entries from live state GIS and board services.
 * Runtime board, search detail fields, and map identity pins read this stored wire.
 *
 * Preview / throwaway only. Do not run against production `main`.
 * Does not rewrite saltwater `salinityClass` marks.
 *
 * Usage: npx tsx scripts/catalog/refresh-fishing-catalog.ts
 */
import 'dotenv/config';
import { sql } from 'drizzle-orm';
import { closeDb, getDb, isDatabaseConfigured } from '@/db';
import { catalogEntries, catalogPlaces } from '@/db/schema';
import { freshwaterToSeed } from '@/lib/catalog/freshwater-seed';
import {
  loadFreshwaterCatalogRowsForImport,
  loadFreshwaterStockingYearForImport,
} from './freshwater-import';

function databaseHostname(): string {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) return '';
  return new URL(url).hostname;
}

function isAllowedRefreshDatabase(): boolean {
  const host = databaseHostname();
  return host === 'localhost' || host === '127.0.0.1' || host.includes('ep-frosty-cell-b7jy0xvi');
}

async function main() {
  if (!isDatabaseConfigured()) {
    console.error('DATABASE_URL or DATABASE_URL_UNPOOLED is not set.');
    process.exit(1);
  }
  if (!isAllowedRefreshDatabase()) {
    console.error('catalog:refresh-fishing-catalog only runs on localhost or the preview Neon branch.');
    process.exit(1);
  }

  const rows = await loadFreshwaterCatalogRowsForImport();
  if (rows.length < 100) {
    console.error(`Freshwater catalog refresh aborted: only ${rows.length} live board rows.`);
    process.exit(1);
  }
  const stockingYear = await loadFreshwaterStockingYearForImport();
  const db = getDb();
  const now = new Date();
  const seen = new Set<string>();
  let upserted = 0;

  for (const row of rows) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    const { place, entry } = freshwaterToSeed(row, stockingYear);
    await db
      .insert(catalogPlaces)
      .values({ ...place, updatedAt: now })
      .onConflictDoUpdate({
        target: catalogPlaces.id,
        set: {
          name: place.name,
          lat: place.lat,
          lng: place.lng,
          terrain: place.terrain,
          updatedAt: now,
        },
      });
    const { placeId, ...rest } = entry;
    await db
      .insert(catalogEntries)
      .values({ ...rest, placeId, updatedAt: now })
      .onConflictDoUpdate({
        target: catalogEntries.id,
        set: {
          placeId,
          slug: entry.slug,
          name: entry.name,
          sourceId: entry.sourceId,
          tags: entry.tags,
          href: entry.href,
          mapHref: entry.mapHref,
          meta: entry.meta,
          searchText: entry.searchText,
          updatedAt: now,
        },
      });
    upserted += 1;
  }

  const counts = await db.execute(sql`
    SELECT
      count(*) FILTER (WHERE kind = 'freshwater_spot' AND meta ? 'wire')::int AS with_wire,
      count(*) FILTER (WHERE kind = 'freshwater_spot')::int AS freshwater,
      count(*) FILTER (WHERE kind = 'saltwater_spot' AND meta->>'salinityClass' = 'saltwater')::int AS saltwater_marks,
      count(*) FILTER (WHERE kind = 'saltwater_spot' AND meta->>'salinityClass' = 'freshwater')::int AS freshwater_marks
    FROM catalog_entries
  `);
  console.log(JSON.stringify({ upserted, stockingYear, ...(counts.rows[0] as object) }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
