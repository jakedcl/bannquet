import { afdKeyMessagesBody } from '@/lib/mountain-weather/afd-key-messages';
import { placeHasSummitForecast } from '@/lib/mountain-weather/forecast-summit-available';
import type { OfficeBulletinBundle } from '@/lib/mountain-weather/read-office-bulletins';
import type { readAllLocationsForPlace, readRecForPlace } from '@/lib/mountain-weather/read-place-rec';
import type { readMtnPointForPlace } from '@/lib/mountain-weather/read-mtn-point';
import type { readMansfieldPack } from '@/lib/mountain-weather/read-mansfield-pack';

type RecList = Awaited<ReturnType<typeof readRecForPlace>>;
type AllLocs = Awaited<ReturnType<typeof readAllLocationsForPlace>>;
type MtnPoint = Awaited<ReturnType<typeof readMtnPointForPlace>>;
type Mansfield = Awaited<ReturnType<typeof readMansfieldPack>>;

export function placeHasForecastBriefing({
  bulletins,
  rec,
  allLocationsFiltered,
  mtnPoint,
  mansfieldPack,
  placeElevationFt,
}: {
  bulletins: OfficeBulletinBundle | null | undefined;
  rec: RecList | null | undefined;
  allLocationsFiltered: AllLocs | null | undefined;
  mtnPoint: MtnPoint | null | undefined;
  mansfieldPack: Mansfield | null | undefined;
  placeElevationFt?: number | null;
}): boolean {
  if (bulletins?.afd?.status !== 'error' && bulletins?.afd?.data) {
    const raw = afdKeyMessagesBody(bulletins.afd.data);
    if (raw?.trim()) return true;
  }
  return placeHasSummitForecast(rec, allLocationsFiltered, mtnPoint, mansfieldPack, placeElevationFt);
}