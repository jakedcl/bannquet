import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';
import type { StationEntry } from '@/lib/mountain-weather/station-directory';
import type { StationLocation } from '@/lib/mountain-weather/station-location-types';
import { buildStationLocationMap } from '@/lib/mountain-weather/station-locations-build';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import {
  placeStationLayout,
  RULES,
  type PlacePoint,
  type PlaceStationLink,
  type PlaceStations,
} from '@/lib/mountain-weather/place-stations-layout';

const LOCATIONS = buildStationLocationMap();
const DIRECTORY = buildStationDirectoryFromConfigs();

/** Offline / import layout tests — same location map as catalog import, no Postgres. */
export function linksForPlaceFromFiles(place: PlacePoint): PlaceStationLink[] {
  const links: PlaceStationLink[] = [];
  for (const station of DIRECTORY) {
    const loc = LOCATIONS.get(station.id);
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

export function stationsForPlaceFromFiles(place: PlacePoint): PlaceStations {
  return placeStationLayout(linksForPlaceFromFiles(place), place);
}

export function stationDirectoryFromFiles(): StationEntry[] {
  return DIRECTORY;
}

export function stationLocationFromFiles(id: string): StationLocation | null {
  return LOCATIONS.get(id) ?? null;
}