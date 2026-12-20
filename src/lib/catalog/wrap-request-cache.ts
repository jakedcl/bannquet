import { unstable_cache } from 'next/cache';
import { catalogUsesDirectPostgresReads, memoCatalogDirectRead } from '@/lib/catalog/direct-postgres';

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
  const cached = unstable_cache(read, [cacheKey], options);
  return () => {
    if (catalogUsesDirectPostgresReads()) {
      return memoCatalogDirectRead(cacheKey, read);
    }
    return cached();
  };
}