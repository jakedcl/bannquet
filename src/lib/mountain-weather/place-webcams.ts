import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { findMountainPlaceCatalogEntry } from '@/lib/mountain-weather/places';
import { RULES, stationsForPlace, type PlacePoint, type PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import { stationDirectory } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { webcams, type WebcamDef } from '@/lib/mountain-weather/webcam-registry';

/**
 * Which webcams a place gets beyond explicit config `placeIds`. Worked out on each call from saved files.
 * Full explanation: docs/internal/webcams.md.
 */
export const WEBCAM_RULES = {
  radiusKm: 10,
  /** Summits may show up to this many dynamic matches; explicit `placeIds` and linked-station cams come first and are never dropped for the cap. */
  summitCap: 8,
  /** Bases and towns get at most one nearest webcam within the radius. */
  baseMax: 1,
} as const;

const radiusMi = () => WEBCAM_RULES.radiusKm / 1.609344;

export type WebcamPosition = { lat: number; lon: number; elevationFt: number | null };

export type WebcamPlaceLink = {
  webcam: WebcamDef;
  distanceMi: number;
  atPlace: boolean;
};

/** Pin from explicit lat/lon in config, else the first station id that has a location. */
export function webcamPosition(webcam: WebcamDef): WebcamPosition | null {
  if (webcam.lat != null && webcam.lon != null) {
    return { lat: webcam.lat, lon: webcam.lon, elevationFt: webcam.elevationFt };
  }
  for (const stationId of webcam.stationIds) {
    const loc = stationLocation(stationId);
    if (!loc) continue;
    const station = stationDirectory().find((row) => row.id === stationId);
    const elevationFt = webcam.elevationFt ?? station?.elevationFt ?? loc.elevationFt;
    return { lat: loc.lat, lon: loc.lon, elevationFt };
  }
  return null;
}

function isDynamicEligible(webcam: WebcamDef): boolean {
  if (webcam.dynamic === false) return false;
  return webcamPosition(webcam) !== null;
}

function webcamLinksForPlace(place: PlacePoint, pool: WebcamDef[]): WebcamPlaceLink[] {
  const links: WebcamPlaceLink[] = [];
  for (const webcam of pool) {
    const pos = webcamPosition(webcam);
    if (!pos) continue;
    const distanceMi = Math.round(milesBetween(place.lat, place.lng, pos.lat, pos.lon) * 10) / 10;
    if (distanceMi > radiusMi()) continue;
    const gap = place.elevationFt !== null && pos.elevationFt !== null ? place.elevationFt - pos.elevationFt : null;
    const atPlace = distanceMi <= RULES.atPlace.miles && gap !== null && Math.abs(gap) <= RULES.atPlace.feet;
    links.push({ webcam, distanceMi, atPlace });
  }
  return links.sort((a, b) => a.distanceMi - b.distanceMi || a.webcam.id.localeCompare(b.webcam.id));
}

/** Webcams from `placeIds` in config. */
export function explicitWebcamsForPlace(placeId: string, all: WebcamDef[] = webcams()): WebcamDef[] {
  return all.filter((w) => w.placeIds.includes(placeId));
}

/** Station ids the Live tab shows for this place (picks, observers, snow-depth, and the collapsed nearby list). */
function linkedStationIds(place: PlacePoint): Set<string> {
  const layout = stationsForPlace(place);
  const ids = new Set<string>();
  const add = (link: PlaceStationLink | null | undefined) => {
    if (link) ids.add(link.station.id.toUpperCase());
  };
  for (const link of layout.atPlace) add(link);
  add(layout.closestInElevation);
  add(layout.nearest);
  for (const link of layout.observers) add(link);
  for (const link of layout.snowDepthNear) add(link);
  for (const link of layout.others) add(link);
  add(layout.fallback?.closestInElevation);
  add(layout.fallback?.nearest);
  return ids;
}

/**
 * Webcams whose `stationIds` include a station this place shows on its Live tab.
 * `excludePlaceIds` still blocks a cam. Already-listed `placeIds` matches are omitted.
 */
export function stationWebcamsForPlace(placeId: string, place: PlacePoint, all: WebcamDef[] = webcams()): WebcamDef[] {
  const stationIds = linkedStationIds(place);
  return all.filter(
    (w) =>
      !w.excludePlaceIds.includes(placeId) &&
      !w.placeIds.includes(placeId) &&
      w.stationIds.some((id) => stationIds.has(id.toUpperCase())),
  );
}

/** Distance-based matches; honors `dynamic: false`, missing pins, and per-webcam `excludePlaceIds`. */
export function dynamicWebcamsForPlace(placeId: string, place: PlacePoint, all: WebcamDef[] = webcams()): WebcamDef[] {
  const pool = all.filter(
    (w) => isDynamicEligible(w) && !w.excludePlaceIds.includes(placeId) && !w.placeIds.includes(placeId),
  );
  const links = webcamLinksForPlace(place, pool);
  if (place.isBase) return links.slice(0, WEBCAM_RULES.baseMax).map((link) => link.webcam);
  const atPlace = links.filter((link) => link.atPlace);
  const rest = links.filter((link) => !link.atPlace);
  return [...atPlace, ...rest].slice(0, WEBCAM_RULES.summitCap).map((link) => link.webcam);
}

export type PlaceWebcamBreakdown = {
  explicit: WebcamDef[];
  fromStations: WebcamDef[];
  dynamic: WebcamDef[];
  final: WebcamDef[];
};

export function placeWebcamBreakdown(placeId: string, place: PlacePoint, all: WebcamDef[] = webcams()): PlaceWebcamBreakdown {
  const explicit = explicitWebcamsForPlace(placeId, all);
  const fromStations = stationWebcamsForPlace(placeId, place, all);
  const taken = new Set([...explicit, ...fromStations].map((w) => w.id));
  let dynamic = dynamicWebcamsForPlace(placeId, place, all).filter((w) => !taken.has(w.id));
  if (!place.isBase) {
    const room = Math.max(0, WEBCAM_RULES.summitCap - explicit.length - fromStations.length);
    dynamic = dynamic.slice(0, room);
  }
  return { explicit, fromStations, dynamic, final: [...explicit, ...fromStations, ...dynamic] };
}

export function mergeWebcamsForPlace(placeId: string, place: PlacePoint, all: WebcamDef[] = webcams()): WebcamDef[] {
  return placeWebcamBreakdown(placeId, place, all).final;
}

/** Dynamic-only webcams newly linked vs explicit config, with distance in miles (for reports). */
export function gainedWebcamsForPlace(
  placeId: string,
  place: PlacePoint,
  all: WebcamDef[] = webcams(),
): Array<{ webcamId: string; distanceMi: number }> {
  const { explicit, dynamic } = placeWebcamBreakdown(placeId, place, all);
  const explicitIds = new Set(explicit.map((w) => w.id));
  const pool = all.filter(
    (w) => isDynamicEligible(w) && !w.excludePlaceIds.includes(placeId) && !w.placeIds.includes(placeId),
  );
  const links = webcamLinksForPlace(place, pool);
  const linkById = new Map(links.map((link) => [link.webcam.id, link.distanceMi]));
  return dynamic
    .filter((w) => !explicitIds.has(w.id))
    .map((w) => ({ webcamId: w.id, distanceMi: linkById.get(w.id) ?? NaN }));
}

export function webcamsForPlaceWithPoint(placeId: string): WebcamDef[] {
  const catalog = findMountainPlaceCatalogEntry(placeId);
  if (!catalog) return explicitWebcamsForPlace(placeId);
  const place: PlacePoint = {
    lat: catalog.lat,
    lng: catalog.lng,
    elevationFt: catalog.elevationFt,
    isBase: catalog.isBase,
  };
  return mergeWebcamsForPlace(placeId, place);
}