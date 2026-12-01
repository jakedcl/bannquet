import { readFreshwaterBoardQuery } from '@/lib/fishing/freshwater-board-query';
import { loadFreshwaterBoard } from '@/lib/fishing/freshwater-page-data';
import { readFreshwaterState, readFreshwaterTab } from '@/lib/fishing/freshwater-states';

/** Board JSON is safe to cache at the edge; loaders keep their own unstable_cache layers. */
export const revalidate = 600;

const CACHE_HEADER = 'public, s-maxage=600, stale-while-revalidate=3600';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const state = readFreshwaterState(searchParams.get('state') ?? undefined);
  const tab = readFreshwaterTab(searchParams.get('tab') ?? undefined);
  const query = readFreshwaterBoardQuery(searchParams);
  const now = Date.now();

  try {
    const body = await loadFreshwaterBoard(state, tab, now, query);
    return Response.json(body, {
    headers: {
      'Cache-Control': CACHE_HEADER,
    },
  });
  } catch (error) {
    console.error('Freshwater board API failed', error);
    return Response.json({
      error: 'Freshwater data did not load.',
      problems: ['Freshwater data did not load.'],
      rows: [],
      total: 0,
      offset: query.offset,
      limit: query.limit,
      kinds: [],
      layout: 'summary',
      sourceLinks: [],
      emptyLinks: [],
      trout: null,
      stockingNote: null,
      stockingTruncated: false,
      parkingError: null,
      parkingTruncated: false,
    }, { status: 503 });
  }
}