import { unstable_cache } from 'next/cache';
import { sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogItems } from '@/db/schema';
import { buildCatalogMemory } from '@/lib/catalog/build-memory';
import { loadCatalogFreshwaterItems } from '@/lib/catalog/build-freshwater';
import type { CatalogItem, CatalogWhere } from '@/lib/catalog/types';

function rowToItem(row: typeof catalogItems.$inferSelect): CatalogItem {
  return {
    id: row.id,
    slug: row.slug,
    kind: row.kind as CatalogItem['kind'],
    name: row.name,
    region: row.region,
    state: row.state,
    lat: row.lat,
    lng: row.lng,
    elevationFt: row.elevationFt,
    tags: row.tags ?? [],
    href: row.href,
    mapHref: row.mapHref,
    sourceId: row.sourceId,
    where: (row.where as CatalogWhere | null) ?? null,
    meta: (row.meta as Record<string, unknown>) ?? {},
    searchText: row.searchText,
  };
}

async function readCatalogFromPostgres(): Promise<CatalogItem[] | null> {
  if (!isDatabaseConfigured()) return null;
  try {
    const rows = await getDb().select().from(catalogItems);
    if (rows.length === 0) return null;
    return rows.map(rowToItem);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('catalog_items') || message.includes('does not exist')) {
      return null;
    }
    console.error('catalog_items read failed; using in-memory catalog', error);
    return null;
  }
}

const loadCatalogCached = unstable_cache(readCatalogFromPostgres, ['catalog-items-v1'], {
  revalidate: 3600,
  tags: ['catalog', 'site-search'],
});

/** Canonical catalog rows: Postgres when migrated and seeded, otherwise the in-memory builder. */
export async function loadCatalogItems(): Promise<CatalogItem[]> {
  const fromDb = await loadCatalogCached();
  if (fromDb) return fromDb;
  const [memory, freshwater] = await Promise.all([Promise.resolve(buildCatalogMemory()), loadCatalogFreshwaterItems()]);
  return [...memory, ...freshwater];
}

export async function catalogTableReady(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  try {
    const result = await getDb().execute(
      sql`SELECT to_regclass('public.catalog_items') IS NOT NULL AS ok`,
    );
    const row = result.rows[0] as { ok?: boolean } | undefined;
    return Boolean(row?.ok);
  } catch {
    return false;
  }
}