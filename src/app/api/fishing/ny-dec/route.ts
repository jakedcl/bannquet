import { unstable_cache } from 'next/cache';
import { backcountryZoomBucket } from '@/lib/backcountry/arcgis-query';
import { loadNyDecFishing, nyDecFishingActiveForBbox } from '@/lib/fishing/ny-dec-fishing';
import { emptyNyDecFishingLoad } from '@/lib/fishing/ny-dec-load-result';

const CACHE_SECONDS = 86_400;

const loadCached = unstable_cache(
  async (bbox: string, zoom: number) => loadNyDecFishing({ bbox, zoom }),
  ['fishing-ny-dec'],
  { revalidate: CACHE_SECONDS, tags: ['fishing-ny-dec'] },
);

function cacheHeaders(): HeadersInit {
  return {
    'Cache-Control': `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=3600`,
  };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const bbox = searchParams.get('bbox');
  const zoomRaw = searchParams.get('zoom');
  if (!bbox || !zoomRaw) {
    return Response.json({ error: 'bbox and zoom required' }, { status: 400 });
  }
  const zoom = Number(zoomRaw);
  if (!Number.isFinite(zoom)) {
    return Response.json({ error: 'invalid zoom' }, { status: 400 });
  }

  if (!nyDecFishingActiveForBbox(bbox)) {
    return Response.json(emptyNyDecFishingLoad(), { headers: cacheHeaders() });
  }

  const bucket = backcountryZoomBucket(zoom);
  const body = await loadCached(bbox, bucket);
  return Response.json(body, { headers: cacheHeaders() });
}