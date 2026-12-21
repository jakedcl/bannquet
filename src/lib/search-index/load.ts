import { loadCommandSearchIndex } from '@/lib/command-search-index';
import { buildMapImageIndexCards } from '@/lib/search-index/map-images';
import { buildAvalancheSearchIndexCards } from '@/lib/search-index/static-alerts';
import { commandItemsToSearchIndexCards } from '@/lib/search-index/project';
import type { SearchIndexCard } from '@/lib/search-index/types';
import type { CommandSearchItem } from '@/lib/command-search';

function mergeSearchIndexCards(staticCards: SearchIndexCard[], dynamicCards: SearchIndexCard[]): SearchIndexCard[] {
  const byKey = new Map<string, SearchIndexCard>();
  const add = (card: SearchIndexCard) => {
    const key = `${card.type}:${card.href}`;
    if (!byKey.has(key)) byKey.set(key, card);
  };
  for (const card of staticCards) add(card);
  for (const card of dynamicCards) add(card);
  return [...byKey.values()];
}

export function buildStaticSearchIndexCards(): SearchIndexCard[] {
  return mergeSearchIndexCards(buildMapImageIndexCards(), buildAvalancheSearchIndexCards());
}

export function commandItemsToMergedSearchIndex(commandItems: readonly CommandSearchItem[]): SearchIndexCard[] {
  const projected = commandItemsToSearchIndexCards(commandItems);
  return mergeSearchIndexCards(buildStaticSearchIndexCards(), projected);
}

export async function loadSearchIndexCards(): Promise<SearchIndexCard[]> {
  return commandItemsToMergedSearchIndex(await loadCommandSearchIndex());
}