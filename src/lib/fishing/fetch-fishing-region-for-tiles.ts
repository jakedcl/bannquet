import { withFetchRetry } from '@/lib/fetch-retry';
import { tileBuildGridBboxes } from '@/lib/backcountry/tile-build-region';
import { mergeFishingGisLoads } from '@/lib/fishing/fishing-gis-client';
import type { FishingGisLoadResult, FishingGisSourceId } from '@/lib/fishing/fishing-gis-types';
import { getFishingSource } from '@/lib/fishing/fishing-source-registry';
import { fishingMapViewportSourcesForBbox } from '@/lib/fishing/fishing-map-viewport-sources';
import { loadFishingViewport } from '@/lib/fishing/fishing-viewport-load';

const TILE_FETCH_ZOOM = 14;

async function mapPool<T, R>(
  items: T[],
  concurrency: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  async function run(): Promise<void> {
    while (next < items.length) {
      const index = next++;
      results[index] = await worker(items[index]!);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => run()));
  return results;
}

function featureKey(feature: GeoJSON.Feature): string {
  const props = feature.properties ?? {};
  const kind = props.kind ?? 'unknown';
  const objectId = props.objectId ?? '';
  const source = props.source ?? '';
  if (objectId) return `${source}:${kind}:${objectId}`;
  const geom = feature.geometry;
  if (geom?.type === 'Point') {
    const c = geom.coordinates;
    return `${source}:${kind}:${c[0]},${c[1]}`;
  }
  return `${source}:${kind}:${JSON.stringify(geom).slice(0, 80)}`;
}

/** Pull official fishing GIS for the offline tile build extent. */
export async function fetchFishingRegionForTiles(options?: {
  gridStepDegrees?: number;
  concurrency?: number;
  lastGood?: ReadonlyMap<string, FishingGisLoadResult>;
}): Promise<{
  merged: FishingGisLoadResult;
  featureCountByKind: Record<string, number>;
  skippedSources: FishingGisSourceId[];
  sourcesForCache: Map<string, FishingGisLoadResult>;
}> {
  const bboxes = tileBuildGridBboxes(options?.gridStepDegrees ?? 1);
  const concurrency = options?.concurrency ?? 4;
  const lastGood = options?.lastGood ?? new Map<string, FishingGisLoadResult>();
  const byKey = new Map<string, GeoJSON.Feature>();
  const skippedSources = new Set<FishingGisSourceId>();
  const freshBySource = new Map<string, GeoJSON.Feature[]>();

  await mapPool(bboxes, concurrency, async (bbox) => {
    const sources: FishingGisSourceId[] = fishingMapViewportSourcesForBbox(bbox);
    const out = await loadFishingViewport(
      sources,
      async (sourceId) => {
        const def = getFishingSource(sourceId);
        if (!def) {
          throw new Error(`fishing tile fetch: unknown source ${sourceId}`);
        }
        return withFetchRetry(() => def.loader({ bbox, zoom: TILE_FETCH_ZOOM }), {
          attempts: 3,
          baseDelayMs: 1_500,
        });
      },
      lastGood as ReadonlyMap<FishingGisSourceId, FishingGisLoadResult>,
    );
    for (const failed of out.failed) {
      skippedSources.add(failed);
      if (lastGood.has(failed)) {
        console.warn(`fishing tile fetch: using last good data for ${failed} (bbox ${bbox})`);
      } else {
        console.warn(`fishing tile fetch: skipping ${failed} for bbox ${bbox} (no cache)`);
      }
    }
    for (const [sourceId, body] of out.good) {
      const bucket = freshBySource.get(sourceId) ?? [];
      for (const feature of body.features) {
        bucket.push(feature);
      }
      freshBySource.set(sourceId, bucket);
    }
    for (const feature of out.merged.features) {
      const key = featureKey(feature);
      if (!byKey.has(key)) byKey.set(key, feature);
    }
  });

  if (skippedSources.size > 0) {
    console.warn(
      `fishing tile fetch skipped sources (used cache where available): ${[...skippedSources].sort().join(', ')}`,
    );
  }

  const features = [...byKey.values()] as FishingGisLoadResult['features'];
  const featureCountByKind: Record<string, number> = {};
  for (const feature of features) {
    const kind = feature.properties?.kind;
    if (kind) featureCountByKind[kind] = (featureCountByKind[kind] ?? 0) + 1;
  }

  const sourcesForCache = new Map<string, FishingGisLoadResult>();
  for (const [source, layerFeatures] of freshBySource) {
    const counts: Record<string, number> = {};
    for (const feature of layerFeatures) {
      const kind = feature.properties?.kind;
      if (kind) counts[kind] = (counts[kind] ?? 0) + 1;
    }
    sourcesForCache.set(source, {
      type: 'FeatureCollection',
      features: layerFeatures as FishingGisLoadResult['features'],
      counts,
    });
  }
  for (const [source, body] of lastGood) {
    if (!sourcesForCache.has(source) && body.features.length > 0) {
      sourcesForCache.set(source, body);
    }
  }

  return {
    merged: { type: 'FeatureCollection', features, counts: featureCountByKind },
    featureCountByKind,
    skippedSources: [...skippedSources].sort(),
    sourcesForCache,
  };
}