import { unstable_cache } from 'next/cache';
import { backcountryZoomBucket } from '@/lib/backcountry/arcgis-query';
import { emptyFishingGisLoad } from '@/lib/fishing/fishing-load-result';
import { fishingSourceActiveForBbox } from '@/lib/fishing/fishing-source-meta';
import {
  DEFAULT_FISHING_CACHE_SECONDS,
  degradedFishingLoad,
  getFishingSource,
} from '@/lib/fishing/fishing-source-registry';

function cacheHeaders(seconds: number): HeadersInit {
  return {
    'Cache-Control': `public, s-maxage=${seconds}, stale-while-revalidate=3600`,
  };
}

export async function GET(
  request: Request,
  context: { params: Promise<{ source: string }> },
) {
  const { source: sourceParam } = await context.params;
  const source = getFishingSource(sourceParam);
  if (!source) {
    return Response.json({ error: 'unknown source' }, { status: 404 });
  }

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

  const seconds = source.cacheSeconds ?? DEFAULT_FISHING_CACHE_SECONDS;

  if (!fishingSourceActiveForBbox(source.id, bbox)) {
    return Response.json(emptyFishingGisLoad(), { headers: cacheHeaders(seconds) });
  }

  const bucket = backcountryZoomBucket(zoom);
  const loadCached = unstable_cache(
    async (b: string, z: number) => source.loader({ bbox: b, zoom: z }),
    [`fishing-${source.id}`],
    { revalidate: seconds, tags: [`fishing-${source.id}`] },
  );

  // Failures throw out of unstable_cache (so they are never cached) and become a degraded empty result.
  try {
    const body = await loadCached(bbox, bucket);
    return Response.json(body, { headers: cacheHeaders(seconds) });
  } catch (error) {
    return Response.json(degradedFishingLoad(error), {
      headers: { 'Cache-Control': 'public, s-maxage=30' },
    });
  }
}
