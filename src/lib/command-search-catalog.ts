import { unstable_cache } from 'next/cache';
import { assertUnderNextDataCacheLimit } from '@/lib/catalog/cache-limit';
import { catalogToCommandItemsDeduped } from '@/lib/catalog/tide-command';
import { loadCatalogItems } from '@/lib/catalog/load';
import type { CommandSearchItem } from '@/lib/command-search';

async function buildCatalogCommandSearchItems(): Promise<CommandSearchItem[]> {
  const catalog = await loadCatalogItems();
  const items = catalogToCommandItemsDeduped(catalog);
  assertUnderNextDataCacheLimit(items, 'command-search-catalog-static-v2');
  return items;
}

/** Cmd+K rows from Postgres catalog only (cached under 2 MB). */
export const loadCatalogCommandSearchItems = unstable_cache(
  buildCatalogCommandSearchItems,
  ['command-search-catalog-static-v2'],
  { revalidate: 3600, tags: ['site-search', 'catalog'] },
);