import { FISHING_SOURCE_META, fishingSourceActiveForBbox } from './fishing-source-meta';
import type { FishingGisSourceId } from './fishing-gis-types';

/** Sources whose state envelope touches the viewport bbox. */
export function fishingSourcesForBbox(bbox: string): FishingGisSourceId[] {
  return FISHING_SOURCE_META.filter((meta) => fishingSourceActiveForBbox(meta.id, bbox)).map((meta) => meta.id);
}
