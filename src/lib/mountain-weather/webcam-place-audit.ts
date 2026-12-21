import { readFileSync } from 'node:fs';
import path from 'node:path';
import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog';
import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import placesFile from '../../../config/mountain-weather/places.json';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';
import type { MountainPlace } from '@/lib/mountain-weather/places';
import type { PlacePoint } from '@/lib/mountain-weather/place-stations';
import { dynamicWebcamsForPlace, explicitWebcamsForPlace, webcamPosition } from '@/lib/mountain-weather/place-webcams';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import { webcamsFromFiles } from '@/lib/mountain-weather/webcams-from-files';

type WaterStationFeature = {
  geometry: { coordinates: [number, number] };
  properties: { id: string; name: string; kind: string };
};

/**
 * Max horizontal distance for suggesting an explicit `placeIds` link in config (not the 10 km dynamic radius).
 * Hub/index cams and statewide viewers stay unlinked beyond this.
 */
export const EXPLICIT_PLACE_LINK_MAX_KM = 25;

const maxMi = () => (EXPLICIT_PLACE_LINK_MAX_KM * 1000) / 1609.344;

export type WebcamNearestPlace = {
  placeId: string;
  placeName: string;
  distanceMi: number;
  distanceKm: number;
};

export type WebcamPlaceAuditRow = {
  id: string;
  name: string;
  linkedPlaceIds: string[];
  nearest: WebcamNearestPlace | null;
  unlinkedReason: string | null;
};

function kmFromMi(mi: number): number {
  return Math.round(mi * 1.609344 * 10) / 10;
}

export async function nearestPlaceToWebcam(webcam: WebcamDef, places?: MountainPlace[]): Promise<WebcamNearestPlace | null> {
  const list = places ?? mountainPlacesFromConfig();
  const pos = await webcamPosition(webcam);
  if (!pos) return null;
  let best: WebcamNearestPlace | null = null;
  for (const place of list) {
    const distanceMi = milesBetween(place.lat, place.lng, pos.lat, pos.lon);
    const row: WebcamNearestPlace = {
      placeId: place.id,
      placeName: place.name,
      distanceMi,
      distanceKm: kmFromMi(distanceMi),
    };
    if (!best || row.distanceMi < best.distanceMi) best = row;
  }
  return best;
}

export type WebcamAuditPlace = { id: string; label: string; point: PlacePoint };

function riverGaugeAuditPlaces(): WebcamAuditPlace[] {
  const file = path.join(process.cwd(), 'config/maps/water-stations.geojson');
  const geo = JSON.parse(readFileSync(file, 'utf8')) as { features: WaterStationFeature[] };
  return geo.features
    .filter((f) => f.properties.kind === 'river')
    .map((f) => {
      const [lon, lat] = f.geometry.coordinates;
      return {
        id: `fw-${f.properties.id}`,
        label: f.properties.name,
        point: { lat, lng: lon, elevationFt: null, isBase: true },
      };
    });
}

function mountainPlacesFromConfig(): MountainPlace[] {
  return placesFile.states.flatMap((state) =>
    state.sections.flatMap((section) =>
      section.places.map((place) => ({
        id: place.id,
        name: place.name,
        lat: place.lat,
        lng: place.lon,
        elevationFt: place.elevationFt,
        office: place.office as MountainWfo,
        gridId: place.gridId,
        isBase: place.isBase,
      })),
    ),
  );
}

/** Mountain catalog places plus freshwater gauges and saltwater tide stations that have coordinates. */
export async function allWebcamAuditPlaces(): Promise<WebcamAuditPlace[]> {
  const rows: WebcamAuditPlace[] = [];
  for (const place of mountainPlacesFromConfig()) {
    rows.push({
      id: place.id,
      label: place.name,
      point: {
        lat: place.lat,
        lng: place.lng,
        elevationFt: place.elevationFt,
        isBase: place.isBase,
      },
    });
  }
  rows.push(...riverGaugeAuditPlaces());
  for (const station of COOPS_NE_TIDE_CATALOG) {
    rows.push({
      id: `sw-${station.id}`,
      label: station.name,
      point: { lat: station.lat, lng: station.lon, elevationFt: null, isBase: true },
    });
  }
  return rows;
}

/** Whether this webcam appears on any place Live tab (explicit or dynamic). */
export async function linkedPlaceIdsForWebcam(webcamId: string): Promise<string[]> {
  const ids: string[] = [];
  const all = webcamsFromFiles();
  for (const place of await allWebcamAuditPlaces()) {
    const explicit = explicitWebcamsForPlace(place.id, all);
    const taken = new Set(explicit.map((w) => w.id));
    const dynamic = (await dynamicWebcamsForPlace(place.id, place.point, all)).filter((w) => !taken.has(w.id));
    if ([...explicit, ...dynamic].some((w) => w.id === webcamId)) ids.push(place.id);
  }
  return ids.sort();
}

export async function auditWebcamPlaces(all: WebcamDef[] = webcamsFromFiles()): Promise<WebcamPlaceAuditRow[]> {
  const places = await allWebcamAuditPlaces();
  const placesByCamera = new Map<string, string[]>();
  for (const place of places) {
    const explicit = explicitWebcamsForPlace(place.id, all);
    const taken = new Set(explicit.map((w) => w.id));
  const dynamic = (await dynamicWebcamsForPlace(place.id, place.point, all)).filter((w) => !taken.has(w.id));
    for (const webcam of [...explicit, ...dynamic]) {
      const ids = placesByCamera.get(webcam.id) ?? [];
      ids.push(place.id);
      placesByCamera.set(webcam.id, ids);
    }
  }
  const mountainOnly = mountainPlacesFromConfig();
  return Promise.all(
    all.map(async (webcam) => {
      const linkedPlaceIds = (placesByCamera.get(webcam.id) ?? []).sort();
      const nearest = await nearestPlaceToWebcam(webcam, mountainOnly);
      let unlinkedReason: string | null = null;
      if (linkedPlaceIds.length === 0) {
        if (!nearest) unlinkedReason = 'No map pin (add stationIds or lat/lon in webcams.json).';
        else if (nearest.distanceMi > maxMi()) {
          unlinkedReason = `Nearest place (${nearest.placeName}) is ${nearest.distanceKm} km away; over the ${EXPLICIT_PLACE_LINK_MAX_KM} km explicit-link threshold.`;
        } else if (webcam.dynamic === false && webcam.placeIds.length === 0) {
          unlinkedReason = `dynamic:false with empty placeIds; nearest is ${nearest.placeName} (${nearest.distanceKm} km).`;
        } else {
          unlinkedReason = 'Not linked by explicit or dynamic rules (check caps and excludePlaceIds).';
        }
      }
      return { id: webcam.id, name: webcam.name, linkedPlaceIds, nearest, unlinkedReason };
    }),
  );
}