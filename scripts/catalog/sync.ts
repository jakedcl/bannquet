/**
 * Upsert static catalog rows into Postgres (`catalog_items`).
 * Idempotent: safe to run after deploy or when config changes.
 */
import 'dotenv/config';
import { notInArray } from 'drizzle-orm';
import { catalogItems } from '@/db/schema';
import { getDb, closeDb, isDatabaseConfigured } from '@/db';
import { buildCatalogMemory } from '@/lib/catalog/build-memory';

async function main() {
  if (!isDatabaseConfigured()) {
    console.error('DATABASE_URL is not set.');
    process.exit(1);
  }

  const rows = buildCatalogMemory();
  const db = getDb();
  const now = new Date();

  await db.transaction(async (tx) => {
    for (const item of rows) {
      await tx
        .insert(catalogItems)
        .values({
          id: item.id,
          slug: item.slug,
          kind: item.kind,
          name: item.name,
          region: item.region,
          state: item.state,
          lat: item.lat,
          lng: item.lng,
          elevationFt: item.elevationFt,
          tags: item.tags,
          href: item.href,
          mapHref: item.mapHref,
          sourceId: item.sourceId,
          where: item.where,
          meta: item.meta,
          searchText: item.searchText,
          updatedAt: now,
        })
        .onConflictDoUpdate({
          target: catalogItems.id,
          set: {
            slug: item.slug,
            kind: item.kind,
            name: item.name,
            region: item.region,
            state: item.state,
            lat: item.lat,
            lng: item.lng,
            elevationFt: item.elevationFt,
            tags: item.tags,
            href: item.href,
            mapHref: item.mapHref,
            sourceId: item.sourceId,
            where: item.where,
            meta: item.meta,
            searchText: item.searchText,
            updatedAt: now,
          },
        });
    }

    const keepIds = rows.map((row) => row.id);
    if (keepIds.length > 0) {
      await tx.delete(catalogItems).where(notInArray(catalogItems.id, keepIds));
    }
  });

  console.log(`catalog:sync upserted ${rows.length} rows`);
  await closeDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});