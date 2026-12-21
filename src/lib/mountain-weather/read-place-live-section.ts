import { cache } from 'react';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import type { PlaceMapsData } from '@/lib/mountain-weather/map-types';
import { readPlaceLive, type PlaceLiveData } from '@/lib/mountain-weather/read-place-live';
import { readPlaceMaps } from '@/lib/mountain-weather/read-place-maps';
import { readPlaceSnow } from '@/lib/mountain-weather/read-place-snow';
import type { SnowGroundReading } from '@/lib/mountain-weather/snow-types';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';

export type PlaceLiveSectionData = {
  live: PlaceLiveData | null;
  liveError: string | null;
  snowGroundRows: SnowGroundReading[] | null;
  snowError: string | null;
  mapsData: PlaceMapsData | null;
  mapsError: string | null;
};

function settleError(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason);
}

const readPlaceSnowGround = cache(async (place: MountainPlace) => {
  const snow = await readPlaceSnow(place);
  return {
    onTheGround: snow.onTheGround,
    nohrscTableUrl: snow.nohrscTableUrl,
  };
});

/**
 * One parallel load for the live Suspense slice. Dedupes snow/maps with other streams via React `cache`
 * on the underlying readers. Uses allSettled so one slow or failed feed cannot reject the whole page.
 */
export async function readPlaceLiveSection(input: {
  place: MountainPlace;
  stateCode: MountainStateCode;
  sectionId: string;
  showSnow: boolean;
}): Promise<PlaceLiveSectionData> {
  const { place, stateCode, sectionId, showSnow } = input;
  const mapsPromise = readPlaceMaps(place, { state: stateCode, sectionId });
  const snowPromise = showSnow ? readPlaceSnowGround(place) : Promise.resolve(null);

  const [liveR, snowR, mapsR] = await Promise.allSettled([
    readPlaceLive(place),
    snowPromise,
    mapsPromise,
  ]);

  return {
    live: liveR.status === 'fulfilled' ? liveR.value : null,
    liveError: liveR.status === 'rejected' ? settleError(liveR.reason) : null,
    snowGroundRows:
      snowR.status === 'fulfilled' && snowR.value ? snowR.value.onTheGround : showSnow ? [] : null,
    snowError: snowR.status === 'rejected' ? settleError(snowR.reason) : null,
    mapsData: mapsR.status === 'fulfilled' ? mapsR.value : null,
    mapsError: mapsR.status === 'rejected' ? settleError(mapsR.reason) : null,
  };
}