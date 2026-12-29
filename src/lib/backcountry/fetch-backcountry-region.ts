import { mapPool } from '@/lib/map-pool';
import { withFetchRetry } from '@/lib/fetch-retry';
import { featuresInBbox } from '@/lib/tiles/geojson-bbox';
import { mergeBackcountryLoads } from './backcountry-merge';
import type { BackcountryLoadResult } from './load-result';
import { emptyBackcountryLoad } from './load-result';
import type { BackcountryApiSourceId } from './sources';
import { parseBackcountryBbox } from './parse-bbox';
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

async function loadSourceForTiles(
  source: GisSourceId,
  opts: BackcountryLoadOptions,
): Promise<BackcountryLoadResult> {
  return withFetchRetry(() => LOADERS[source](opts), { attempts: 3, baseDelayMs: 1_500 });
}

function loadFromCacheForBbox(
  cached: BackcountryLoadResult,
  bbox: [number, number, number, number],
): BackcountryLoadResult {
  const features = featuresInBbox(cached.features, bbox) as BackcountryLoadResult['features'];
  const counts: Record<string, number> = {};
  for (const feature of features) {
    const kind = feature.properties?.kind;
    if (kind) counts[kind] = (counts[kind] ?? 0) + 1;
  }
  return { type: 'FeatureCollection', features, counts };
}

/** Pulls official backcountry features for the tile build extent, deduped by feature id. */
export async function fetchBackcountryRegionForTiles(options?: {
  gridStepDegrees?: number;
  concurrency?: number;
  lastGood?: ReadonlyMap<string, BackcountryLoadResult>;
}): Promise<{
  split: SplitBackcountryCollections;
  featureCountByKind: Record<string, number>;
  skippedSources: GisSourceId[];
  sourcesForCache: Map<string, BackcountryLoadResult>;
}> {
  const bboxes = tileBuildGridBboxes(options?.gridStepDegrees ?? 1);
  const concurrency = options?.concurrency ?? 4;
  const lastGood = options?.lastGood ?? new Map<string, BackcountryLoadResult>();
  const byId = new Map<string, GeoJSON.Feature>();
  const skippedSources = new Set<GisSourceId>();
  const freshBySource = new Map<string, GeoJSON.Feature[]>();

  await mapPool(bboxes, concurrency, async (bboxStr) => {
    const bboxTuple = parseBackcountryBbox(bboxStr);
    if (!bboxTuple) return;
    const sources = backcountrySourcesForBbox(bboxStr);
    const loads = await Promise.all(
      sources.map(async (source) => {
        try {
          const body = await loadSourceForTiles(source, { bbox: bboxStr, zoom: TILE_FETCH_ZOOM });
          const bucket = freshBySource.get(source) ?? [];
          const seen = new Set(
            bucket.map((f) =>
              f.id != null
                ? String(f.id)
                : `${f.properties?.source}-${f.properties?.kind}-${f.properties?.objectId}`,
            ),
          );
          for (const feature of body.features) {
            const key =
              feature.id != null
                ? String(feature.id)
                : `${feature.properties?.source}-${feature.properties?.kind}-${feature.properties?.objectId}`;
            if (seen.has(key)) continue;
            seen.add(key);
            bucket.push(feature);
          }
          freshBySource.set(source, bucket);
          return { source, body };
        } catch (err) {
          skippedSources.add(source);
          const detail = err instanceof Error ? err.message : String(err);
          const cached = lastGood.get(source);
          if (cached && cached.features.length > 0) {
            console.warn(
              `backcountry tile fetch: using last good data for ${source} (bbox ${bboxStr}): ${detail}`,
            );
            return { source, body: loadFromCacheForBbox(cached, bboxTuple) };
          }
          console.warn(
            `backcountry tile fetch: skipping ${source} for bbox ${bboxStr} (no cache): ${detail}`,
          );
          return { source, body: emptyBackcountryLoad() };
        }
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

  if (skippedSources.size > 0) {
    console.warn(`backcountry tile fetch skipped sources (used cache where available): ${[...skippedSources].sort().join(', ')}`);
  }

  const combined: BackcountryLoadResult = {
    type: 'FeatureCollection',
    features: [...byId.values()] as BackcountryLoadResult['features'],
    counts: {},
  };
  for (const feature of combined.features) {
    const kind = feature.properties.kind;
    combined.counts[kind] = (combined.counts[kind] ?? 0) + 1;
  }

  const sourcesForCache = new Map<string, BackcountryLoadResult>();
  for (const [source, features] of freshBySource) {
    const counts: Record<string, number> = {};
    for (const feature of features) {
      const kind = feature.properties?.kind;
      if (kind) counts[kind] = (counts[kind] ?? 0) + 1;
    }
    sourcesForCache.set(source, {
      type: 'FeatureCollection',
      features: features as BackcountryLoadResult['features'],
      counts,
    });
  }
  for (const [source, body] of lastGood) {
    if (!sourcesForCache.has(source) && body.features.length > 0) {
      sourcesForCache.set(source, body);
    }
  }

  const split = mergeBackcountryLoads([
    { source: 'ny-dec', body: combined },
  ]);
  return {
    split,
    featureCountByKind: { ...combined.counts },
    skippedSources: [...skippedSources].sort(),
    sourcesForCache,
  };
}