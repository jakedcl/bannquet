import { unstable_cache } from 'next/cache';
import { backcountryZoomBucket } from '@/lib/backcountry/arcgis-query';
import { emptyFishingGisLoad } from '@/lib/fishing/fishing-load-result';
import { FISHING_GIS_SOURCES, type FishingGisSourceId } from '@/lib/fishing/fishing-gis-types';
import { loadNhFishing, nhFishingActiveForBbox } from '@/lib/fishing/nh-fishing';
import { loadNyDecFishing, nyDecFishingActiveForBbox } from '@/lib/fishing/ny-dec-fishing';
import { loadVtFishing, vtFishingActiveForBbox } from '@/lib/fishing/vt-fishing';

const CACHE_SECONDS = 86_400;

function isFishingGisSource(value: string): value is FishingGisSourceId {
  return (FISHING_GIS_SOURCES as readonly string[]).includes(value);
}

const loaders = {
  'ny-dec': loadNyDecFishing,
  vt: loadVtFishing,
  nh: loadNhFishing,
} as const;

const activeForBbox = {
  'ny-dec': nyDecFishingActiveForBbox,
  vt: vtFishingActiveForBbox,
  nh: nhFishingActiveForBbox,
} as const;

function cacheHeaders(): HeadersInit {
  return {
    'Cache-Control': `public, s-maxage=${CACHE_SECONDS}, stale-while-revalidate=3600`,
  };
}

export async function GET(
  request: Request,
  context: { params: Promise<{ source: string }> },
) {
  const { source } = await context.params;
  if (!isFishingGisSource(source)) {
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

  if (!activeForBbox[source](bbox)) {
    return Response.json(emptyFishingGisLoad(), { headers: cacheHeaders() });
  }

  const bucket = backcountryZoomBucket(zoom);
  const loadCached = unstable_cache(
    async (b: string, z: number) => loaders[source]({ bbox: b, zoom: z }),
    [`fishing-${source}`],
    { revalidate: CACHE_SECONDS, tags: [`fishing-${source}`] },
  );

  const body = await loadCached(bbox, bucket);
  return Response.json(body, { headers: cacheHeaders() });
}