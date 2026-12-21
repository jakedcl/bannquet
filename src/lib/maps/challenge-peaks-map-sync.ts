import type { FilterSpecification } from 'maplibre-gl';

/** MapLibre filter: show challenge peaks that are not paired to a catalog mountain place. */
export function challengePeaksStandaloneFilter(): FilterSpecification {
  return ['any', ['!', ['has', 'placeId']], ['==', ['get', 'placeId'], '']] as FilterSpecification;
}

/** When mountain place pins are off, every list summit can draw on the Peaks layer. */
export function challengePeaksLayerFilter(hidePeaksAtMountainPlaces: boolean): FilterSpecification | null {
  return hidePeaksAtMountainPlaces ? challengePeaksStandaloneFilter() : null;
}

export function challengePeaksVisibleOnMap(
  collection: GeoJSON.FeatureCollection,
  hidePeaksAtMountainPlaces: boolean,
): number {
  if (!hidePeaksAtMountainPlaces) return collection.features.length;
  return collection.features.filter((feature) => {
    const placeId = feature.properties?.placeId;
    return typeof placeId !== 'string' || placeId.length === 0;
  }).length;
}