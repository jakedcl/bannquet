import { tileBuildGridBboxes } from '@/lib/backcountry/tile-build-region';
import { mergeFishingGisLoads } from '@/lib/fishing/fishing-gis-client';
import type { FishingGisLoadResult, FishingGisSourceId } from '@/lib/fishing/fishing-gis-types';
import { getFishingSource } from '@/lib/fishing/fishing-source-registry';
import { fishingMapViewportSourcesForBbox } from '@/lib/fishing/fishing-map-viewport-sources';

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
}): Promise<{ merged: FishingGisLoadResult; featureCountByKind: Record<string, number> }> {
  const bboxes = tileBuildGridBboxes(options?.gridStepDegrees ?? 1);
  const concurrency = options?.concurrency ?? 4;
  const byKey = new Map<string, GeoJSON.Feature>();

  await mapPool(bboxes, concurrency, async (bbox) => {
    const sources: FishingGisSourceId[] = fishingMapViewportSourcesForBbox(bbox);
    const loads = await Promise.all(
      sources.map(async (sourceId) => {
        const def = getFishingSource(sourceId);
        if (!def) {
          throw new Error(`fishing tile fetch: unknown source ${sourceId}`);
        }
        try {
          return await def.loader({ bbox, zoom: TILE_FETCH_ZOOM });
        } catch (error) {
          const detail = error instanceof Error ? error.message : String(error);
          throw new Error(`fishing tile fetch failed for ${sourceId} (bbox ${bbox}): ${detail}`, {
            cause: error,
          });
        }
      }),
    );
    const merged = mergeFishingGisLoads(loads);
    for (const feature of merged.features) {
      const key = featureKey(feature);
      if (!byKey.has(key)) byKey.set(key, feature);
    }
  });

  const features = [...byKey.values()] as FishingGisLoadResult['features'];
  const featureCountByKind: Record<string, number> = {};
  for (const feature of features) {
    const kind = feature.properties?.kind;
    if (kind) featureCountByKind[kind] = (featureCountByKind[kind] ?? 0) + 1;
  }

  return {
    merged: { type: 'FeatureCollection', features, counts: featureCountByKind },
    featureCountByKind,
  };
}