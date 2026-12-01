import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox';
import { bboxTouchesState } from '@/lib/backcountry/state-bbox';
import { FISHING_GIS_SOURCES, type FishingGisSourceId } from './fishing-gis-types';

export function fishingSourcesForBbox(bbox: string): FishingGisSourceId[] {
  const parsed = parseBackcountryBbox(bbox);
  if (!parsed) return [];
  const sources: FishingGisSourceId[] = [];
  if (bboxTouchesState(parsed, 'NY')) sources.push('ny-dec');
  if (bboxTouchesState(parsed, 'VT')) sources.push('vt');
  if (bboxTouchesState(parsed, 'NH')) sources.push('nh');
  return sources.filter((id) => (FISHING_GIS_SOURCES as readonly string[]).includes(id));
}