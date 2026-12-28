import { unstable_cache } from 'next/cache';
import { eq } from 'drizzle-orm';
import { getDb, isDatabaseConfigured } from '@/db';
import { catalogBlobs } from '@/db/schema';
import type { CatalogBlobKey } from '@/lib/catalog/blob-keys';
import { catalogUsesDirectPostgresReads, memoCatalogDirectRead } from '@/lib/catalog/direct-postgres';
import { CATALOG_CACHE_VERSION } from '@/lib/catalog/wrap-request-cache';
import { CatalogUnavailableError } from '@/lib/catalog/load';

async function readCatalogBlobRaw(key: CatalogBlobKey): Promise<unknown> {
  if (!isDatabaseConfigured()) {
    throw new CatalogUnavailableError('DATABASE_URL is required for catalog blobs.');
  }
  const [row] = await getDb().select().from(catalogBlobs).where(eq(catalogBlobs.key, key)).limit(1);
  if (!row) {
    throw new CatalogUnavailableError(`Catalog blob "${key}" is missing. Run npm run catalog:import once on this database.`);
  }
  return row.data;
}

function cachedCatalogBlob<T>(key: CatalogBlobKey): () => Promise<T> {
  return unstable_cache(async () => readCatalogBlobRaw(key) as Promise<T>, [`catalog-blob-${key}-v1`, CATALOG_CACHE_VERSION], {
    revalidate: 3600,
    tags: ['catalog'],
  });
}

const blobLoaders = new Map<CatalogBlobKey, () => Promise<unknown>>();

/** Typed catalog snapshot from Postgres. */
export function getCatalogBlob<T>(key: CatalogBlobKey): Promise<T> {
  if (!isDatabaseConfigured()) {
    throw new CatalogUnavailableError('DATABASE_URL is required for catalog blobs.');
  }
  if (catalogUsesDirectPostgresReads()) {
    return memoCatalogDirectRead(`blob:${key}`, () => readCatalogBlobRaw(key) as Promise<T>);
  }
  let loader = blobLoaders.get(key);
  if (!loader) {
    loader = cachedCatalogBlob<T>(key);
    blobLoaders.set(key, loader);
  }
  return loader() as Promise<T>;
}