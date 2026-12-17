import { mergeBackcountryLoads } from './backcountry-merge';
import type { BackcountryLoadResult } from './load-result';
import type { BackcountryApiSourceId } from './sources';
import { backcountrySourcesForBbox } from './source-routing';
import { tileBuildGridBboxes } from './tile-build-region';
import { loadAtBackcountry } from './at';
import { loadCtProtectedBackcountry } from './ct-protected';
import { loadMaBackcountry } from './ma';
import { loadNhBackcountry } from './nh';
import { loadPaDcnrBackcountry } from './pa-dcnr';
import { loadNyDecBackcountry } from './ny-dec';
import { loadPadUsBackcountry } from './pad-us';
import { loadUsfsBackcountry } from './usfs';
import { loadVtBackcountry } from './vt';
import type { BackcountryLoadOptions } from './ny-dec';
import type { SplitBackcountryCollections } from './backcountry-merge';

type Loader = (opts: BackcountryLoadOptions) => Promise<BackcountryLoadResult>;

type GisSourceId = Exclude<BackcountryApiSourceId, 'community'>;

const LOADERS: Record<GisSourceId, Loader> = {
  'ny-dec': loadNyDecBackcountry,
  at: loadAtBackcountry,
  usfs: loadUsfsBackcountry,
  'pad-us': loadPadUsBackcountry,
  nh: loadNhBackcountry,
  vt: loadVtBackcountry,
  ma: loadMaBackcountry,
  ct: loadCtProtectedBackcountry,
  'pa-dcnr': loadPaDcnrBackcountry,
};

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

/** Pulls official backcountry features for the tile build extent, deduped by feature id. */
export async function fetchBackcountryRegionForTiles(options?: {
  gridStepDegrees?: number;
  concurrency?: number;
}): Promise<{ split: SplitBackcountryCollections; featureCountByKind: Record<string, number> }> {
  const bboxes = tileBuildGridBboxes(options?.gridStepDegrees ?? 1);
  const concurrency = options?.concurrency ?? 4;
  const byId = new Map<string, GeoJSON.Feature>();

  await mapPool(bboxes, concurrency, async (bbox) => {
    const sources = backcountrySourcesForBbox(bbox);
    const loads = await Promise.all(
      sources.map(async (source) => {
        const body = await LOADERS[source]({ bbox, zoom: TILE_FETCH_ZOOM });
        return { source, body };
      }),
    );
    for (const { body } of loads) {
      for (const feature of body.features) {
        const key =
          feature.id != null
            ? String(feature.id)
            : `${feature.properties?.source}-${feature.properties?.kind}-${feature.properties?.objectId}`;
        if (!byId.has(key)) byId.set(key, feature);
      }
    }
  });

  const combined: BackcountryLoadResult = {
    type: 'FeatureCollection',
    features: [...byId.values()] as BackcountryLoadResult['features'],
    counts: {},
  };
  for (const feature of combined.features) {
    const kind = feature.properties.kind;
    combined.counts[kind] = (combined.counts[kind] ?? 0) + 1;
  }

  const split = mergeBackcountryLoads(
  [
    { source: 'ny-dec', body: combined },
  ]);
  return { split, featureCountByKind: { ...combined.counts } };
}