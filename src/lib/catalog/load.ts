import { unstable_cache } from 'next/cache';
import { eq, sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogEntries, catalogPlaces } from '@/db/schema';
import { catalogUsesDirectPostgresReads, memoCatalogDirectRead } from '@/lib/catalog/direct-postgres';
import { catalogRowToItem } from '@/lib/catalog/entry-row';
import type { CatalogItem } from '@/lib/catalog/types';

export class CatalogUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CatalogUnavailableError';
  }
}

async function readCatalogFromPostgres(): Promise<CatalogItem[]> {
  if (!isDatabaseConfigured()) {
    throw new CatalogUnavailableError('DATABASE_URL is required for the site catalog.');
  }
  const ready = await catalogTablesReady();
  if (!ready) {
    throw new CatalogUnavailableError('Catalog tables are missing. Apply migration 0037_catalog_core.sql, then run npm run catalog:import once.');
  }
  const rows = await getDb()
    .select({ entry: catalogEntries, place: catalogPlaces })
    .from(catalogEntries)
    .leftJoin(catalogPlaces, eq(catalogEntries.placeId, catalogPlaces.id));
  if (rows.length === 0) {
    throw new CatalogUnavailableError('Catalog is empty. Run npm run catalog:import once on this database before deploy.');
  }
  return rows.map(({ entry, place }) => catalogRowToItem(entry, place));
}

const loadCatalogCached = unstable_cache(readCatalogFromPostgres, ['catalog-entries-v2'], {
  revalidate: 3600,
  tags: ['catalog', 'site-search'],
});

/** Canonical catalog rows from Postgres (no JSON fallback). */
export async function loadCatalogItems(): Promise<CatalogItem[]> {
  if (catalogUsesDirectPostgresReads()) {
    return memoCatalogDirectRead('catalog-entries', readCatalogFromPostgres);
  }
  return loadCatalogCached();
}

export async function catalogTablesReady(): Promise<boolean> {
  if (!isDatabaseConfigured()) return false;
  try {
    const result = await getDb().execute(
      sql`SELECT to_regclass('public.catalog_entries') IS NOT NULL AS ok`,
    );
    const row = result.rows[0] as { ok?: boolean } | undefined;
    return Boolean(row?.ok);
  } catch {
    return false;
  }
}

/** @deprecated use catalogTablesReady */
export async function catalogTableReady(): Promise<boolean> {
  return catalogTablesReady();
}