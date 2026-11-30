import type { NyDecFishingLoadResult, NyDecFishingProperties } from './ny-dec-types';

export function emptyNyDecFishingLoad(): NyDecFishingLoadResult {
  return { type: 'FeatureCollection', features: [], counts: {} };
}

export function pushFishingFeature(
  result: NyDecFishingLoadResult,
  feature: GeoJSON.Feature<GeoJSON.Geometry, NyDecFishingProperties>,
): void {
  result.features.push(feature);
  const kind = feature.properties.kind;
  result.counts[kind] = (result.counts[kind] ?? 0) + 1;
}