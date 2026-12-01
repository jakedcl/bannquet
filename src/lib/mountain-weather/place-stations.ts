import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { stationDirectory, type StationEntry } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';

/**
 * Which stations a place shows on its Live tab, worked out on each call from saved files
 * (stations, their locations, places). Nothing is fetched and nothing is scored: there are two plain picks,
 * each a sort on one measure, plus a list of everything within range.
 *
 *   closestInElevation  among stations within 15 mi, the one whose elevation is nearest the place's
 *   nearest             the station closest on the map, at any elevation
 *   others              every other station within 10 mi, nearest first
 *
 * A link is a statement about where two things are, never a claim that a station measures the place.
 */
export const ELEVATION_PICK_MAX_MI = 15;
export const OTHERS_MAX_MI = 10;
/** Within this distance and elevation gap a station counts as at the place ("on the summit", "at this place"). */
export const AT_PLACE = { miles: 1, feet: 500 } as const;

export type PlaceStationLink = {
  station: StationEntry;
  distanceMi: number;
  stationElevationFt: number | null;
  /** Place minus station: positive means the station is lower than the place. Null when either is unknown. */
  stationLowerByFt: number | null;
  /** Within {@link AT_PLACE} of the place. */
  atPlace: boolean;
  /** The station's location was placed by hand. */
  approximate: boolean;
};

export type PlaceStations = {
  /** Null when no station within {@link ELEVATION_PICK_MAX_MI} has a known elevation. */
  closestInElevation: PlaceStationLink | null;
  /** Null only when the place's state has no located station at all. Equal to closestInElevation when one station is both. */
  nearest: PlaceStationLink | null;
  /** Other stations within {@link OTHERS_MAX_MI}, nearest first, without the two picks. */
  others: PlaceStationLink[];
};

type PlacePoint = { lat: number; lon: number; elevationFt: number | null };

/** Every located station with its distance and elevation gap from the place. Cameras are left out (they are webcams). */
export function linksForPlace(place: PlacePoint): PlaceStationLink[] {
  const links: PlaceStationLink[] = [];
  for (const station of stationDirectory()) {
    if (station.tag === 'Camera') continue;
    const loc = stationLocation(station.id);
    if (!loc) continue;
    const distanceMi = Math.round(milesBetween(place.lat, place.lon, loc.lat, loc.lon) * 10) / 10;
    const stationElevationFt = station.elevationFt ?? loc.elevationFt;
    const gap = place.elevationFt !== null && stationElevationFt !== null ? place.elevationFt - stationElevationFt : null;
    links.push({
      station,
      distanceMi,
      stationElevationFt,
      stationLowerByFt: gap,
      atPlace: distanceMi <= AT_PLACE.miles && gap !== null && Math.abs(gap) <= AT_PLACE.feet,
      approximate: loc.approximate,
    });
  }
  return links.sort((a, b) => a.distanceMi - b.distanceMi || a.station.id.localeCompare(b.station.id));
}

export function stationsForPlace(place: PlacePoint): PlaceStations {
  const links = linksForPlace(place);
  const nearest = links[0] ?? null;
  let closestInElevation: PlaceStationLink | null = null;
  for (const link of links) {
    if (link.distanceMi > ELEVATION_PICK_MAX_MI || link.stationLowerByFt === null) continue;
    const gap = Math.abs(link.stationLowerByFt);
    if (!closestInElevation || gap < Math.abs(closestInElevation.stationLowerByFt!)) closestInElevation = link;
  }
  const picked = new Set([nearest?.station.id, closestInElevation?.station.id]);
  const others = links.filter((link) => link.distanceMi <= OTHERS_MAX_MI && !picked.has(link.station.id));
  return { closestInElevation, nearest, others };
}
