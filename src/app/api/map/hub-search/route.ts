import { loadMapHubSearchIndex } from '@/lib/maps/map-hub-search-index';

export const revalidate = 600;

const CACHE_HEADER = 'public, s-maxage=600, stale-while-revalidate=3600';

export async function GET() {
  try {
    const items = await loadMapHubSearchIndex();
    return Response.json({ items }, { headers: { 'Cache-Control': CACHE_HEADER } });
  } catch (error) {
    console.error('Map hub search index failed', error);
    return Response.json({ items: [], error: 'Search index did not load.' }, { status: 503 });
  }
}