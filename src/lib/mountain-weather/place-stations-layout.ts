import { STATION_DISTANCE_RULES } from '@/lib/mountain-weather/place-station-display';
import type { StationEntry } from '@/lib/mountain-weather/station-directory';

/**
 * Which stations a place shows on its Live tab — distance rules and layout only (no catalog I/O).
 * Full explanation: docs/internal/live-tab.md.
 */
export const RULES = {
  atPlace: { miles: 1, feet: 500 },
  elevationMiles: 10,
  elevationGoodEnoughFt: 1500,
  elevationFarMiles: 15,
  nearestMaxMiles: 15,
  listMiles: 10,
  observerLimit: 3,
  snowDepthLimit: 3,
} as const;

export type PlaceStationLink = {
  station: StationEntry;
  distanceMi: number;
  stationElevationFt: number | null;
  stationLowerByFt: number | null;
  atPlace: boolean;
  approximate: boolean;
};

export type PlaceStations = {
  atPlace: PlaceStationLink[];
  closestInElevation: PlaceStationLink | null;
  nearest: PlaceStationLink | null;
  observers: PlaceStationLink[];
  others: PlaceStationLink[];
  snowDepthNear: PlaceStationLink[];
  fallback: { closestInElevation: PlaceStationLink | null; nearest: PlaceStationLink | null } | null;
};

export type PlacePoint = { lat: number; lng: number; elevationFt: number | null; isBase?: boolean };

const isObserver = (link: PlaceStationLink) => link.station.source === 'OBSERVER';
const isSnowDepthOnly = (link: PlaceStationLink) => link.station.snowDepthOnly === true;
const gapOf = (link: PlaceStationLink) => Math.abs(link.stationLowerByFt ?? Infinity);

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

/** Shared layout step after distance links are built (runtime or file-backed). */
export function placeStationLayout(all: PlaceStationLink[], place: PlacePoint): PlaceStations {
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

export function stationIdsToRead(stations: PlaceStations): string[] {
  const fallback = stations.fallback ? [stations.fallback.closestInElevation, stations.fallback.nearest] : [];
  const ids = [...stations.atPlace, stations.closestInElevation, stations.nearest, ...fallback, ...stations.observers, ...stations.snowDepthNear, ...stations.others]
    .filter((link): link is PlaceStationLink => link !== null)
    .map((link) => link.station.id);
  return [...new Set(ids)];
}
