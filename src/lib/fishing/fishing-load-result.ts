import type { FishingGisLoadResult, FishingGisProperties } from './fishing-gis-types';

export function emptyFishingGisLoad(): FishingGisLoadResult {
  return { type: 'FeatureCollection', features: [], counts: {} };
}

export function pushFishingGisFeature(
  result: FishingGisLoadResult,
  feature: GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>,
): void {
  result.features.push(feature);
  const kind = feature.properties.kind;
  result.counts[kind] = (result.counts[kind] ?? 0) + 1;
}