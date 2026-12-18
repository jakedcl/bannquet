import { unstable_cache } from 'next/cache';
import { loadCommandSearchIndex } from '@/lib/command-search-index';
import { commandItemsToSiteSearch } from '@/lib/command-search-bridge';
import type { SiteSearchItem } from '@/lib/site-search';

/**
 * Legacy site-search shape, built from the same Cmd+K index as `/api/search`.
 * Header search uses the command palette; this remains for any callers that still
 * expect `SiteSearchItem[]`.
 */

async function buildSiteSearchIndex(): Promise<SiteSearchItem[]> {
  return commandItemsToSiteSearch(await loadCommandSearchIndex());
}

export const loadSiteSearchIndex = unstable_cache(buildSiteSearchIndex, ['site-search-index-v2'], {
  revalidate: 3600,
  tags: ['site-search'],
});