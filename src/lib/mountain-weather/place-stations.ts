import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { STATION_DISTANCE_RULES } from '@/lib/mountain-weather/place-station-display';
import { stationDirectory, type StationEntry } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';

/**
 * Which stations a place shows on its Live tab. Worked out on each call from saved files (stations, their
 * locations, places); nothing is fetched and nothing is scored. Each pick is a plain sort on one measure.
 * Full explanation with examples: docs/internal/live-tab.md.
 *
 *   atPlace             stations within 1 mi and 500 ft of the place. When there are any, they are the picks.
 *   closestInElevation  summits only: the station whose elevation is nearest the place's, looking within 10 mi;
 *                       if nothing within 10 mi is within 1,500 ft of the place, it looks out to 15 mi instead.
 *   nearest             the station closest on the map, at any elevation, within 15 mi (shown once if it is also the elevation pick)
 *   observers           volunteer observers within 10 mi, nearest first: they report once a day, so never a pick
 *   others              every other station within 10 mi, nearest first (a collapsed list of links)
 *   fallback            when there are stations at the place: the two picks among the other stations, shown only if
 *                       none of the at-place stations is reporting (Whiteface summit, whose feed is down)
 *
 * Cameras are left out (they become webcams). A link is a statement about where two things are, never a claim
 * that a station measures the place.
 */
export const RULES = {
  /** Within this a station counts as at the place ("On the summit", "At this place"). */
  atPlace: { miles: 1, feet: 500 },
  /** Where the elevation pick looks first. */
  elevationMiles: 10,
  /** If no station within elevationMiles is within this many feet of the place, the pick looks farther. */
  elevationGoodEnoughFt: 1500,
  /** How far the elevation pick may look when nothing close is good enough. */
  elevationFarMiles: 15,
  /** The nearest pick is dropped when the nearest station is farther than this: the place says "No live station here". */
  nearestMaxMiles: 15,
  /** Observers and the collapsed list. */
  listMiles: 10,
  /** At most this many observers are listed. */
  observerLimit: 3,
  /** Snow-table stations (NOHRSC, CoCoRaHS, SCAN, HYD): listed on Live, never the elevation/nearest pick. */
  snowDepthLimit: 3,
} as const;

export type PlaceStationLink = {
  station: StationEntry;
  distanceMi: number;
  stationElevationFt: number | null;
  /** Place minus station: positive means the station is lower than the place. Null when either is unknown. */
  stationLowerByFt: number | null;
  /** Within {@link RULES.atPlace} of the place. */
  atPlace: boolean;
  /** The station's location was placed by hand. */
  approximate: boolean;
};

export type PlaceStations = {
  /** Stations at the place. When this has any, closestInElevation and nearest are null. */
  atPlace: PlaceStationLink[];
  closestInElevation: PlaceStationLink | null;
  /** Null when it is the same station as closestInElevation (shown once), or when atPlace has stations. */
  nearest: PlaceStationLink | null;
  observers: PlaceStationLink[];
  others: PlaceStationLink[];
  /** Snow-depth stations within listMiles (table or SCAN); capped; shown on Live like observers but measured. */
  snowDepthNear: PlaceStationLink[];
  /** Picks among the stations not at the place, for when none of the at-place stations is reporting. */
  fallback: { closestInElevation: PlaceStationLink | null; nearest: PlaceStationLink | null } | null;
};

export type PlacePoint = { lat: number; lng: number; elevationFt: number | null; isBase?: boolean };

const isObserver = (link: PlaceStationLink) => link.station.source === 'OBSERVER';
const isSnowDepthOnly = (link: PlaceStationLink) => link.station.snowDepthOnly === true;
const gapOf = (link: PlaceStationLink) => Math.abs(link.stationLowerByFt ?? Infinity);

/** Every located station with its distance and elevation gap from the place, nearest first. Cameras are left out. */
export function linksForPlace(place: PlacePoint): PlaceStationLink[] {
  const links: PlaceStationLink[] = [];
  for (const station of stationDirectory()) {
    const loc = stationLocation(station.id);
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

/** The station within `miles` whose elevation is nearest the place's; similar gaps break on distance. */
function closestInElevationWithin(links: PlaceStationLink[], miles: number): PlaceStationLink | null {
  let best: PlaceStationLink | null = null;
  for (const link of links) {
    if (link.distanceMi > miles || link.stationLowerByFt === null) continue;
    if (!best) {
      best = link;
      continue;
    }
    const g = gapOf(link);
    const bg = gapOf(best);
    if (g + STATION_DISTANCE_RULES.elevationGapTieFt < bg) best = link;
    else if (g <= bg + STATION_DISTANCE_RULES.elevationGapTieFt && link.distanceMi < best.distanceMi) best = link;
  }
  return best;
}

/** The two picks among `live`: closest in elevation (summits only) and nearest, the second null when they are the same. */
function twoPicks(live: PlaceStationLink[], place: PlacePoint): { closestInElevation: PlaceStationLink | null; nearest: PlaceStationLink | null } {
  let closestInElevation: PlaceStationLink | null = null;
  if (!place.isBase) {
    closestInElevation = closestInElevationWithin(live, RULES.elevationMiles);
    if (!closestInElevation || gapOf(closestInElevation) > RULES.elevationGoodEnoughFt) {
      closestInElevation = closestInElevationWithin(live, RULES.elevationFarMiles) ?? closestInElevation;
    }
  }
  let nearest: PlaceStationLink | null = live[0] && live[0].distanceMi <= RULES.nearestMaxMiles ? live[0] : null;
  if (nearest && closestInElevation && nearest.station.id === closestInElevation.station.id) nearest = null;
  return { closestInElevation, nearest };
}

export function stationsForPlace(place: PlacePoint): PlaceStations {
  const all = linksForPlace(place);
  const snowDepthNear = all
    .filter((link) => isSnowDepthOnly(link) && link.distanceMi <= RULES.listMiles)
    .slice(0, RULES.snowDepthLimit);
  const live = all.filter((link) => !isObserver(link) && !isSnowDepthOnly(link));
  const observers = all.filter((link) => isObserver(link) && link.distanceMi <= RULES.listMiles).slice(0, RULES.observerLimit);

  const atPlace = live.filter((link) => link.atPlace);
  const picks: ReturnType<typeof twoPicks> = atPlace.length === 0 ? twoPicks(live, place) : { closestInElevation: null, nearest: null };
  const fallback = atPlace.length > 0 ? twoPicks(live.filter((link) => !link.atPlace), place) : null;

  const shown = new Set(
    [...atPlace, picks.closestInElevation, picks.nearest, fallback?.closestInElevation, fallback?.nearest]
      .filter(Boolean)
      .map((link) => link!.station.id),
  );
  const others = live.filter((link) => link.distanceMi <= RULES.listMiles && !shown.has(link.station.id));
  return { atPlace, ...picks, observers, snowDepthNear, others, fallback };
}

/** The ids whose readings the Live tab needs (picks, fallback picks and observers; the collapsed list is links only). */
export function stationIdsToRead(stations: PlaceStations): string[] {
  const fallback = stations.fallback ? [stations.fallback.closestInElevation, stations.fallback.nearest] : [];
  return [...stations.atPlace, stations.closestInElevation, stations.nearest, ...fallback, ...stations.observers, ...stations.snowDepthNear]
    .filter((link): link is PlaceStationLink => link !== null)
    .map((link) => link.station.id);
}
