import { unstable_cache } from 'next/cache';
import { backcountryZoomBucket } from '@/lib/backcountry/arcgis-query';
import { emptyFishingGisLoad } from '@/lib/fishing/fishing-load-result';
import { mergeFishingGisLoads } from '@/lib/fishing/fishing-gis-client';
import { fishingSourceActiveForBbox } from '@/lib/fishing/fishing-source-meta';
import {
  DEFAULT_FISHING_CACHE_SECONDS,
  degradedFishingLoad,
  getFishingSource,
} from '@/lib/fishing/fishing-source-registry';
import { fishingMapViewportSourcesForBbox } from '@/lib/fishing/fishing-map-viewport-sources';
import type { FishingGisLoadResult, FishingGisSourceId } from '@/lib/fishing/fishing-gis-types';
import { enrichFishingGisLoad } from '@/lib/fishing/fishing-gis-enrich';

function cacheHeaders(seconds: number): HeadersInit {
  return {
    'Cache-Control': `public, s-maxage=${seconds}, stale-while-revalidate=3600`,
  };
}

async function loadFishingSource(
  sourceId: FishingGisSourceId,
  bbox: string,
  zoom: number,
): Promise<FishingGisLoadResult> {
  const source = getFishingSource(sourceId);
  if (!source) return emptyFishingGisLoad();
  const seconds = source.cacheSeconds ?? DEFAULT_FISHING_CACHE_SECONDS;
  if (!fishingSourceActiveForBbox(sourceId, bbox)) {
    return emptyFishingGisLoad();
  }
  const bucket = backcountryZoomBucket(zoom);
  const loadCached = unstable_cache(
    async (b: string, z: number) => source.loader({ bbox: b, zoom: z }),
    [`fishing-${source.id}`],
    { revalidate: seconds, tags: [`fishing-${source.id}`] },
  );
  try {
    return await loadCached(bbox, bucket);
  } catch (error) {
    return degradedFishingLoad(error);
  }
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

  const sources = fishingMapViewportSourcesForBbox(bbox);
  const loaded = await Promise.all(sources.map((id) => loadFishingSource(id, bbox, zoom)));
  const merged = await enrichFishingGisLoad(mergeFishingGisLoads(loaded));

  return Response.json(
    { ...merged, sourceCount: sources.length },
    { headers: cacheHeaders(DEFAULT_FISHING_CACHE_SECONDS) },
  );
}