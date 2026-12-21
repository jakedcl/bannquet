import type { AllLocationsPlaceSlice } from '@/lib/mountain-weather/all-locations-types';
import type { MtnPointBundle } from '@/lib/mountain-weather/mtn-point-types';
import type { MansfieldPackData } from '@/lib/mountain-weather/read-mansfield-pack';
import type { RecPlaceSlice } from '@/lib/mountain-weather/rec-types';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

type RecList = SourceResult<RecPlaceSlice>[] | null | undefined;
type AllLocs = SourceResult<AllLocationsPlaceSlice>[] | null | undefined;
type MtnPoint = SourceResult<MtnPointBundle> | null | undefined;

export function recSummitResults(rec: RecList | null | undefined) {
  return (rec ?? []).filter((r) => r.status !== 'error' && r.data && (r.data.section.periods.length > 0 || r.data.section.bands.length > 0));
}

export function placeHasSummitForecast(
  rec: RecList | null | undefined,
  allLocations: AllLocs | null | undefined,
  mtnPoint: MtnPoint | null | undefined,
  mansfield: MansfieldPackData | null | undefined,
): boolean {
  if (recSummitResults(rec).length > 0) return true;
  if (allLocations?.some((r) => r.data && r.status !== 'error')) return true;
  if (mtnPoint?.data && mtnPoint.status !== 'error') return true;
  const profile = mansfield?.profile;
  return Boolean(profile && profile.status !== 'error' && profile.data);
}