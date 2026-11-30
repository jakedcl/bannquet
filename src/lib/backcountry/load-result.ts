import type { BackcountryFeatureProperties } from './types';

export type BackcountryLoadResult = {
  type: 'FeatureCollection';
  features: GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>[];
  counts: Record<string, number>;
};

export function emptyBackcountryLoad(): BackcountryLoadResult {
  return { type: 'FeatureCollection', features: [], counts: {} };
}

export function pushFeature(
  result: BackcountryLoadResult,
  feature: GeoJSON.Feature<GeoJSON.Geometry, BackcountryFeatureProperties>,
): void {
  result.features.push(feature);
  const kind = feature.properties.kind;
  result.counts[kind] = (result.counts[kind] ?? 0) + 1;
}