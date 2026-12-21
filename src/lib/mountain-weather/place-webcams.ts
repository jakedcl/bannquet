import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { resolveWebcamPlacePoint, webcamPlaceIdAliases } from '@/lib/place/resolve-webcam-place-point';
import { RULES, stationsForPlace, type PlacePoint, type PlaceStationLink } from '@/lib/mountain-weather/place-stations';
import { stationLocationFromFiles } from '@/lib/mountain-weather/place-stations-from-files';
import { stationDirectory } from '@/lib/mountain-weather/station-directory';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { webcamCatalog } from '@/lib/catalog/load-webcams.server';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';

/**
 * Which webcams a place gets beyond explicit config `placeIds`. Worked out on each call from saved files.
 * Full explanation: docs/internal/webcams.md.
 */
export const WEBCAM_RULES = {
  /** Matches explicit `placeIds` config reach; regional Mesonet and resort cams can link without hand-listing every summit. */
  radiusKm: 25,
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
export async function webcamPosition(webcam: WebcamDef): Promise<WebcamPosition | null> {
  if (webcam.lat != null && webcam.lon != null) {
    return { lat: webcam.lat, lon: webcam.lon, elevationFt: webcam.elevationFt };
  }
  for (const stationId of webcam.stationIds) {
    const fromFiles = stationLocationFromFiles(stationId);
    if (fromFiles) {
      return {
        lat: fromFiles.lat,
        lon: fromFiles.lon,
        elevationFt: webcam.elevationFt ?? fromFiles.elevationFt,
      };
    }
  }
  const directory = await stationDirectory();
  for (const stationId of webcam.stationIds) {
    const loc = await stationLocation(stationId);
    if (!loc) continue;
    const station = directory.find((row) => row.id === stationId);
    const elevationFt = webcam.elevationFt ?? station?.elevationFt ?? loc.elevationFt;
    return { lat: loc.lat, lon: loc.lon, elevationFt };
  }
  return null;
}

async function isDynamicEligible(webcam: WebcamDef): Promise<boolean> {
  if (webcam.dynamic === false) return false;
  return (await webcamPosition(webcam)) !== null;
}

async function webcamLinksForPlace(place: PlacePoint, pool: WebcamDef[]): Promise<WebcamPlaceLink[]> {
  const links: WebcamPlaceLink[] = [];
  for (const webcam of pool) {
    const pos = await webcamPosition(webcam);
    if (!pos) continue;
    const distanceMi = Math.round(milesBetween(place.lat, place.lng, pos.lat, pos.lon) * 10) / 10;
    if (distanceMi > radiusMi()) continue;
    const gap = place.elevationFt !== null && pos.elevationFt !== null ? place.elevationFt - pos.elevationFt : null;
    const atPlace = distanceMi <= RULES.atPlace.miles && gap !== null && Math.abs(gap) <= RULES.atPlace.feet;
    links.push({ webcam, distanceMi, atPlace });
  }
  return links.sort((a, b) => a.distanceMi - b.distanceMi || a.webcam.id.localeCompare(b.webcam.id));
}

async function webcamPool(all?: WebcamDef[]): Promise<WebcamDef[]> {
  return all ?? (await webcamCatalog());
}

/** Webcams from `placeIds` in config. */
export function explicitWebcamsForPlace(placeId: string, all: WebcamDef[]): WebcamDef[] {
  return all.filter((w) => w.placeIds.includes(placeId));
}

/** Station ids the Live tab shows for this place (picks, observers, snow-depth, and the collapsed nearby list). */
async function linkedStationIds(place: PlacePoint): Promise<Set<string>> {
  const layout = await stationsForPlace(place);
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
export async function stationWebcamsForPlace(
  placeId: string,
  place: PlacePoint,
  all?: WebcamDef[],
): Promise<WebcamDef[]> {
  const pool = await webcamPool(all);
  const stationIds = await linkedStationIds(place);
  return pool.filter(
    (w) =>
      !w.excludePlaceIds.includes(placeId) &&
      !w.placeIds.includes(placeId) &&
      w.stationIds.some((id) => stationIds.has(id.toUpperCase())),
  );
}

/** Distance-based matches; honors `dynamic: false`, missing pins, and per-webcam `excludePlaceIds`. */
export async function dynamicWebcamsForPlace(
  placeId: string,
  place: PlacePoint,
  all?: WebcamDef[],
): Promise<WebcamDef[]> {
  const catalog = await webcamPool(all);
  const pool: WebcamDef[] = [];
  for (const w of catalog) {
    if (w.excludePlaceIds.includes(placeId) || w.placeIds.includes(placeId)) continue;
    if (await isDynamicEligible(w)) pool.push(w);
  }
  const links = await webcamLinksForPlace(place, pool);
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

export async function placeWebcamBreakdown(
  placeId: string,
  place: PlacePoint,
  all?: WebcamDef[],
): Promise<PlaceWebcamBreakdown> {
  const catalog = await webcamPool(all);
  const explicit = explicitWebcamsForPlace(placeId, catalog);
  const fromStations = await stationWebcamsForPlace(placeId, place, catalog);
  const taken = new Set([...explicit, ...fromStations].map((w) => w.id));
  let dynamic = (await dynamicWebcamsForPlace(placeId, place, catalog)).filter((w) => !taken.has(w.id));
  if (!place.isBase) {
    const room = Math.max(0, WEBCAM_RULES.summitCap - explicit.length - fromStations.length);
    dynamic = dynamic.slice(0, room);
  }
  return { explicit, fromStations, dynamic, final: [...explicit, ...fromStations, ...dynamic] };
}

export async function mergeWebcamsForPlace(
  placeId: string,
  place: PlacePoint,
  all?: WebcamDef[],
): Promise<WebcamDef[]> {
  return (await placeWebcamBreakdown(placeId, place, all)).final;
}

/** Dynamic-only webcams newly linked vs explicit config, with distance in miles (for reports). */
export async function gainedWebcamsForPlace(
  placeId: string,
  place: PlacePoint,
  all?: WebcamDef[],
): Promise<Array<{ webcamId: string; distanceMi: number }>> {
  const catalog = await webcamPool(all);
  const { explicit, dynamic } = await placeWebcamBreakdown(placeId, place, catalog);
  const explicitIds = new Set(explicit.map((w) => w.id));
  const pool: WebcamDef[] = [];
  for (const w of catalog) {
    if (w.excludePlaceIds.includes(placeId) || w.placeIds.includes(placeId)) continue;
    if (await isDynamicEligible(w)) pool.push(w);
  }
  const links = await webcamLinksForPlace(place, pool);
  const linkById = new Map(links.map((link) => [link.webcam.id, link.distanceMi]));
  return dynamic
    .filter((w) => !explicitIds.has(w.id))
    .map((w) => ({ webcamId: w.id, distanceMi: linkById.get(w.id) ?? NaN }));
}

export async function webcamsForPlaceWithPoint(
  placeId: string,
  coords?: { lat: number; lng: number; elevationFt?: number | null; isBase?: boolean },
): Promise<WebcamDef[]> {
  const all = await webcamCatalog();
  const point = await resolveWebcamPlacePoint(placeId, coords);
  const seen = new Set<string>();
  const out: WebcamDef[] = [];
  for (const alias of webcamPlaceIdAliases(placeId)) {
    const batch = point ? await mergeWebcamsForPlace(alias, point, all) : explicitWebcamsForPlace(alias, all);
    for (const cam of batch) {
      if (seen.has(cam.id)) continue;
      seen.add(cam.id);
      out.push(cam);
    }
  }
  return out;
}