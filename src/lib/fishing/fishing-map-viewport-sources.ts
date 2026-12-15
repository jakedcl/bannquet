import { fishingSourcesForBbox } from '@/lib/fishing/fishing-source-routing';
import type { FishingGisSourceId } from '@/lib/fishing/fishing-gis-types';

/** Positions come from `config/maps/water-stations.geojson`; readings load at popup time. */
export const FISHING_STATIC_STATION_SOURCES: readonly FishingGisSourceId[] = [
  'coops',
  'coops-harbor',
];

export function fishingMapViewportSourcesForBbox(bbox: string): FishingGisSourceId[] {
  const skip = new Set(FISHING_STATIC_STATION_SOURCES);
  return fishingSourcesForBbox(bbox).filter((id) => !skip.has(id));
}