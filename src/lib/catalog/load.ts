import { sql } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogUsesDirectPostgresReads, memoCatalogDirectRead } from '@/lib/catalog/direct-postgres';
import { catalogEntrySelect } from '@/lib/catalog/entry-select';
import { loadCatalogItemsFromChunks } from '@/lib/catalog/load-chunks';
import type { CatalogItem } from '@/lib/catalog/types';

export class CatalogUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CatalogUnavailableError';
  }
}

async function readCatalogFromPostgresLegacy(): Promise<CatalogItem[]> {
  if (!isDatabaseConfigured()) {
    throw new CatalogUnavailableError('DATABASE_URL is required for the site catalog.');
  }
  const ready = await catalogTablesReady();
  if (!ready) {
    throw new CatalogUnavailableError('Catalog tables are missing. Apply migration 0037_catalog_core.sql, then run npm run catalog:import once.');
  }
  return loadCatalogItemsFromChunks();
}

/** Canonical catalog rows from Postgres (no JSON fallback). */
export async function loadCatalogItems(): Promise<CatalogItem[]> {
  if (catalogUsesDirectPostgresReads()) {
    return memoCatalogDirectRead('catalog-entries', readCatalogFromPostgresLegacy);
  }
  return readCatalogFromPostgresLegacy();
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

/** Guard for imports: catalog queries must not pull `search_vector`. */
export function catalogSelectExcludesSearchVector(): boolean {
  return !('searchVector' in catalogEntrySelect) && !('search_vector' in catalogEntrySelect);
}