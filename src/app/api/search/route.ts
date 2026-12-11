import { SITE_SEARCH_CACHE_CONTROL, searchSiteIndex, sitePageItems } from '@/lib/site-search';
import { loadSiteSearchIndex } from '@/lib/site-search-index';

export const revalidate = 3600;

/**
 * GET /api/search           the whole index (the header search filters it in the browser; CDN-cached).
 * GET /api/search?q=marcy   the best matches for one query.
 */
export async function GET(request: Request) {
  try {
    const query = new URL(request.url).searchParams.get('q');
    const index = await loadSiteSearchIndex();
    const headers = { 'Cache-Control': SITE_SEARCH_CACHE_CONTROL };
    if (query === null) return Response.json({ items: index }, { headers });
    return Response.json({ items: searchSiteIndex([...sitePageItems(), ...index], query.slice(0, 80)) }, { headers });
  } catch (error) {
    console.error('Site search index failed', error);
    return Response.json({ items: [], error: 'Search index did not load.' }, { status: 503 });
  }
}
