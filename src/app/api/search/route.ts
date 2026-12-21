import { getViewer } from '@/app/sign-in/actions';
import { loadCommandSearchIndex, mergeCommandSearchItems } from '@/lib/command-search-index';
import { loadCommandSearchMemberItems } from '@/lib/command-search-member';
import { commandItemsToMergedSearchIndex } from '@/lib/search-index/load';
import { searchIndexCards } from '@/lib/search-index/search';
import type { SearchIndexCard, SearchIndexFilter } from '@/lib/search-index/types';
import { SITE_SEARCH_CACHE_CONTROL } from '@/lib/site-search';

export const revalidate = 3600;

/** Cold index build is static-first; allow headroom for capped dynamic slices on first cache fill. */
export const maxDuration = 30;

/**
 * GET /api/search           whole command-search index (CDN-cached; loaded when the palette opens).
 * GET /api/search?q=marcy   best matches for one query (server-side scoring).
 */
async function loadSearchIndexForViewer(): Promise<{ items: SearchIndexCard[]; private: boolean }> {
  const viewer = await getViewer();
  let commandItems = await loadCommandSearchIndex();
  if (viewer?.id) {
    commandItems = mergeCommandSearchItems(commandItems, await loadCommandSearchMemberItems());
    return { items: commandItemsToMergedSearchIndex(commandItems), private: true };
  }
  return { items: commandItemsToMergedSearchIndex(commandItems), private: false };
}

function parseSearchIndexFilter(value: string | null): SearchIndexFilter | undefined {
  if (!value || value === 'all') return undefined;
  const allowed = ['place', 'station', 'webcam', 'alert', 'map_image', 'community'] as const;
  return allowed.includes(value as (typeof allowed)[number]) ? (value as SearchIndexFilter) : undefined;
}

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const query = params.get('q');
    const { items: index, private: privateIndex } = await loadSearchIndexForViewer();
    const headers = {
      'Cache-Control': privateIndex
        ? 'private, max-age=60, stale-while-revalidate=300'
        : SITE_SEARCH_CACHE_CONTROL,
    };
    if (query === null) return Response.json({ items: index }, { headers });
    const filter = parseSearchIndexFilter(params.get('type'));
    const state = params.get('state') ?? undefined;
    const domain = params.get('domain') as SearchIndexCard['domain'] | null;
    return Response.json(
      {
        items: searchIndexCards(index, query.slice(0, 80), {
          filter: filter ?? 'all',
          state,
          domain: domain ?? undefined,
          limit: 50,
        }),
      },
      { headers },
    );
  } catch (error) {
    console.error('Command search index failed', error);
    return Response.json({ items: [], error: 'Search index did not load.' }, { status: 503 });
  }
}