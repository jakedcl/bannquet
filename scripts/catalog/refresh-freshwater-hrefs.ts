/**
 * Point freshwater GIS and stocking catalog hrefs at the fishing map.
 * Gauge pages (`/fishing/[site]`) stay as they are.
 *
 * Preview / throwaway only. Do not run against production `main`.
 * Does not rewrite `meta.wire` or saltwater `salinityClass` marks.
 *
 * Usage: npx tsx scripts/catalog/refresh-freshwater-hrefs.ts
 */
import 'dotenv/config';
import { eq, sql } from 'drizzle-orm';
import { closeDb, getDb, isDatabaseConfigured } from '@/db';
import { catalogEntries, catalogPlaces } from '@/db/schema';
import { freshwaterSpotOpenHref } from '@/lib/catalog/freshwater-spot-href';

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
    console.error('catalog refresh-freshwater-hrefs only runs on localhost or the preview Neon branch.');
    process.exit(1);
  }

  const db = getDb();
  const rows = await db
    .select({
      id: catalogEntries.id,
      href: catalogEntries.href,
      mapHref: catalogEntries.mapHref,
      lat: catalogPlaces.lat,
      lng: catalogPlaces.lng,
    })
    .from(catalogEntries)
    .leftJoin(catalogPlaces, eq(catalogEntries.placeId, catalogPlaces.id))
    .where(eq(catalogEntries.kind, 'freshwater_spot'));

  const now = new Date();
  let updated = 0;
  let unchanged = 0;
  for (const row of rows) {
    const href = freshwaterSpotOpenHref({
      id: row.id,
      href: row.href,
      mapHref: row.mapHref,
      lat: row.lat,
      lng: row.lng,
    });
    if (href === row.href) {
      unchanged += 1;
      continue;
    }
    await db
      .update(catalogEntries)
      .set({ href, updatedAt: now })
      .where(eq(catalogEntries.id, row.id));
    updated += 1;
  }

  const counts = await db.execute(sql`
    SELECT
      count(*) FILTER (WHERE kind = 'freshwater_spot' AND href LIKE '/fishing/freshwater%')::int AS board_hrefs,
      count(*) FILTER (WHERE kind = 'freshwater_spot' AND href ~ '^/fishing/[0-9]+$')::int AS gauge_hrefs,
      count(*) FILTER (WHERE kind = 'freshwater_spot' AND href LIKE '/map%')::int AS map_hrefs,
      count(*) FILTER (WHERE kind = 'freshwater_spot' AND meta ? 'wire')::int AS with_wire,
      count(*) FILTER (WHERE kind = 'saltwater_spot' AND meta->>'salinityClass' = 'saltwater')::int AS saltwater_marks,
      count(*) FILTER (WHERE kind = 'saltwater_spot' AND meta->>'salinityClass' = 'freshwater')::int AS freshwater_marks
    FROM catalog_entries
  `);
  console.log(JSON.stringify({ updated, unchanged, ...(counts.rows[0] as object) }, null, 2));
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
