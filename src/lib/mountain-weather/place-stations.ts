import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import {
  placeStationLayout,
  RULES,
  stationIdsToRead,
  type PlacePoint,
  type PlaceStationLink,
  type PlaceStations,
} from '@/lib/mountain-weather/place-stations-layout';
import { stationDirectory, type StationEntry } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';

export {
  RULES,
  stationIdsToRead,
  placeStationLayout,
  type PlacePoint,
  type PlaceStationLink,
  type PlaceStations,
} from '@/lib/mountain-weather/place-stations-layout';

/** Every located station with its distance and elevation gap from the place, nearest first. Cameras are left out. */
export async function linksForPlace(place: PlacePoint): Promise<PlaceStationLink[]> {
  const links: PlaceStationLink[] = [];
  for (const station of await stationDirectory()) {
    const loc = await stationLocation(station.id);
    if (!loc) continue;
    const distanceMi = Math.round(milesBetween(place.lat, place.lng, loc.lat, loc.lon) * 10) / 10;
    const stationElevationFt = station.elevationFt ?? loc.elevationFt;
    const gap = place.elevationFt !== null && stationElevationFt !== null ? place.elevationFt - stationElevationFt : null;
    links.push({
      station,
      distanceMi,
      stationElevationFt,
      stationLowerByFt: gap,
      atPlace: distanceMi <= RULES.atPlace.miles && gap !== null && Math.abs(gap) <= RULES.atPlace.feet,
      approximate: loc.approximate,
    });
  }
  return links.sort((a, b) => a.distanceMi - b.distanceMi || a.station.id.localeCompare(b.station.id));
}

export async function stationsForPlace(place: PlacePoint): Promise<PlaceStations> {
  return placeStationLayout(await linksForPlace(place), place);
}

export type { StationEntry };