import { loadMapHubSearchIndex } from '@/lib/maps/map-hub-search-index';
import {
  MAP_HUB_SEARCH_CACHE_CONTROL,
  parseMapHubSearchSlice,
  sliceMapHubSearchItems,
} from '@/lib/maps/map-hub-search';

export const revalidate = 600;

export async function GET(request: Request) {
  try {
    const slice = parseMapHubSearchSlice(new URL(request.url).searchParams.get('map'));
    if (slice === undefined) {
      return Response.json(
        { items: [], error: 'Unknown map.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    const items = sliceMapHubSearchItems(await loadMapHubSearchIndex(), slice);
    return Response.json({ items }, { headers: { 'Cache-Control': MAP_HUB_SEARCH_CACHE_CONTROL } });
  } catch (error) {
    console.error('Map hub search index failed', error);
    return Response.json({ items: [], error: 'Search index did not load.' }, { status: 503 });
  }
}
