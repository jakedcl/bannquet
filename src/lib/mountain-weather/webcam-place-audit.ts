import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { allMountainPlaces, type MountainPlace } from '@/lib/mountain-weather/places';
import { mergeWebcamsForPlace, webcamPosition } from '@/lib/mountain-weather/place-webcams';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import { webcamsFromFiles } from '@/lib/mountain-weather/webcams-from-files';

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
  const list = places ?? (await allMountainPlaces());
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

/** Whether this webcam appears on any place Live tab (explicit or dynamic). */
export async function linkedPlaceIdsForWebcam(webcamId: string): Promise<string[]> {
  const ids: string[] = [];
  for (const place of await allMountainPlaces()) {
    const final = await mergeWebcamsForPlace(place.id, place);
    if (final.some((w) => w.id === webcamId)) ids.push(place.id);
  }
  return ids.sort();
}

export async function auditWebcamPlaces(all: WebcamDef[] = webcamsFromFiles()): Promise<WebcamPlaceAuditRow[]> {
  const places = await allMountainPlaces();
  const placesByCamera = new Map<string, string[]>();
  for (const place of places) {
    for (const webcam of await mergeWebcamsForPlace(place.id, place, all)) {
      const ids = placesByCamera.get(webcam.id) ?? [];
      ids.push(place.id);
      placesByCamera.set(webcam.id, ids);
    }
  }
  return Promise.all(
    all.map(async (webcam) => {
      const linkedPlaceIds = (placesByCamera.get(webcam.id) ?? []).sort();
      const nearest = await nearestPlaceToWebcam(webcam, places);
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