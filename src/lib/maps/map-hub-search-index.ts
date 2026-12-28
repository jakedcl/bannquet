import { unstable_cache } from 'next/cache';
import { CATALOG_CACHE_VERSION } from '@/lib/catalog/wrap-request-cache';
import { loadSearchIndexCards } from '@/lib/search-index/load';
import { searchIndexCardsToMapHub } from '@/lib/search-index/map-bridge';
import type { MapHubSearchItem } from '@/lib/maps/map-hub-search';

async function buildMapHubSearchIndex(): Promise<MapHubSearchItem[]> {
  return searchIndexCardsToMapHub(await loadSearchIndexCards());
}

export const loadMapHubSearchIndex = unstable_cache(
  buildMapHubSearchIndex,
  ['map-hub-search-index-v4', CATALOG_CACHE_VERSION],
  { revalidate: 600, tags: ['map-hub-search'] },
);