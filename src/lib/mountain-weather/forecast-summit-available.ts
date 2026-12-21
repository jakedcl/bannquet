import type { AllLocationsPlaceSlice } from '@/lib/mountain-weather/all-locations-types';
import type { MtnPointBundle } from '@/lib/mountain-weather/mtn-point-types';
import { pickRecBandForPlace } from '@/lib/mountain-weather/rec-place-elevation-band';
import type { MansfieldPackData } from '@/lib/mountain-weather/read-mansfield-pack';
import type { RecPlaceSlice } from '@/lib/mountain-weather/rec-types';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

type RecList = SourceResult<RecPlaceSlice>[] | null | undefined;
type AllLocs = SourceResult<AllLocationsPlaceSlice>[] | null | undefined;
type MtnPoint = SourceResult<MtnPointBundle> | null | undefined;

export function recSummitResults(rec: RecList | null | undefined, placeElevationFt?: number | null) {
  return pickRecBandForPlace(rec, placeElevationFt);
}

export function placeHasSummitForecast(
  rec: RecList | null | undefined,
  allLocations: AllLocs | null | undefined,
  mtnPoint: MtnPoint | null | undefined,
  mansfield: MansfieldPackData | null | undefined,
  placeElevationFt?: number | null,
): boolean {
  if (recSummitResults(rec, placeElevationFt).length > 0) return true;
  if (allLocations?.some((r) => r.data && r.status !== 'error')) return true;
  if (mtnPoint?.data && mtnPoint.status !== 'error') return true;
  const profile = mansfield?.profile;
  return Boolean(profile && profile.status !== 'error' && profile.data);
}