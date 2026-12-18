import { unstable_cache } from 'next/cache';
import { loadCommandSearchIndex } from '@/lib/command-search-index';
import { commandItemsToMapHub } from '@/lib/command-search-bridge';
import type { MapHubSearchItem } from '@/lib/maps/map-hub-search';

async function buildMapHubSearchIndex(): Promise<MapHubSearchItem[]> {
  return commandItemsToMapHub(await loadCommandSearchIndex());
}

export const loadMapHubSearchIndex = unstable_cache(
  buildMapHubSearchIndex,
  ['map-hub-search-index-v4'],
  { revalidate: 600, tags: ['map-hub-search'] },
);