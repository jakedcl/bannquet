import { searchCommandIndex, type CommandSearchItem } from '@/lib/command-search';
import { loadCommandSearchIndex } from '@/lib/command-search-index';
import { SITE_SEARCH_CACHE_CONTROL, sitePageItems } from '@/lib/site-search';

export const revalidate = 3600;

/** Cold index build is static-first; allow headroom for capped dynamic slices on first cache fill. */
export const maxDuration = 30;

/**
 * GET /api/search           whole command-search index (CDN-cached; loaded when the palette opens).
 * GET /api/search?q=marcy   best matches for one query (server-side scoring).
 */
export async function GET(request: Request) {
  try {
    const query = new URL(request.url).searchParams.get('q');
    const index = await loadCommandSearchIndex();
    const headers = { 'Cache-Control': SITE_SEARCH_CACHE_CONTROL };
    if (query === null) return Response.json({ items: index }, { headers });
    const remote = index.filter((item) => item.category !== 'pages');
    const pageItems = sitePageItems().map((row) => ({
      id: `page:${row.h}`,
      title: row.t,
      subtitle: row.p,
      category: 'pages' as const,
      href: row.h,
      mapHref: row.h === '/map' || row.h.startsWith('/map/') ? row.h : null,
    }));
    const merged: CommandSearchItem[] = [...pageItems, ...remote];
    return Response.json({ items: searchCommandIndex(merged, query.slice(0, 80)) }, { headers });
  } catch (error) {
    console.error('Command search index failed', error);
    return Response.json({ items: [], error: 'Search index did not load.' }, { status: 503 });
  }
}