import { unstable_cache } from 'next/cache';
import { catalogUsesDirectPostgresReads, memoCatalogDirectRead } from '@/lib/catalog/direct-postgres';

/**
 * Saved catalog reads outlive a deploy by up to an hour. Bump this when a change adds or retires places,
 * so the new build reads the list that `catalog:sync-git-catalog` just wrote.
 */
export const CATALOG_CACHE_VERSION = 'places-2026-12-28b';

type CacheOptions = {
  revalidate: number;
  tags: string[];
};

/** Cross-request cache with direct-postgres test memo, matching other catalog loaders. */
export function wrapCatalogRequestCache<T>(
  cacheKey: string,
  read: () => Promise<T>,
  options: CacheOptions,
): () => Promise<T> {
  const cached = unstable_cache(read, [cacheKey, CATALOG_CACHE_VERSION], options);
  return () => {
    if (catalogUsesDirectPostgresReads()) {
      return memoCatalogDirectRead(cacheKey, read);
    }
    return cached();
  };
}