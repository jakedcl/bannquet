import stationLocationsFile from '../../../config/mountain-weather/station-locations.json';
import stationLocationsHand from '../../../config/mountain-weather/station-locations-hand.json';
import { buildStationDirectoryFromConfigs } from '@/lib/mountain-weather/station-directory-build';
import type { StationEntry } from '@/lib/mountain-weather/station-directory';
import type { StationLocation } from '@/lib/mountain-weather/station-location-types';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import {
  placeStationLayout,
  RULES,
  type PlacePoint,
  type PlaceStationLink,
  type PlaceStations,
} from '@/lib/mountain-weather/place-stations-layout';

type RawLoc = { lat: number; lon: number; elevationFt: number | null; basis: string; approximate?: boolean };

function fileLocationMap(): Map<string, StationLocation> {
  const map = new Map<string, StationLocation>();
  const add = (id: string, raw: RawLoc) => {
    map.set(id, {
      lat: raw.lat,
      lon: raw.lon,
      elevationFt: raw.elevationFt,
      basis: raw.basis,
      approximate: raw.approximate ?? false,
    });
  };
  for (const [id, raw] of Object.entries(stationLocationsFile.stations as Record<string, RawLoc>)) add(id, raw);
  for (const [id, raw] of Object.entries(stationLocationsHand.stations as Record<string, RawLoc>)) add(id, raw);
  return map;
}

const LOCATIONS = fileLocationMap();
const DIRECTORY = buildStationDirectoryFromConfigs();

/** Offline / import / tests — config files only, no Postgres catalog blobs. */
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