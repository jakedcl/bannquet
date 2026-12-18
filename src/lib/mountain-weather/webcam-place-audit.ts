import { milesBetween } from '@/lib/mountain-weather/geo-miles';
import { allMountainPlaces, type MountainPlace } from '@/lib/mountain-weather/places';
import { mergeWebcamsForPlace, webcamPosition } from '@/lib/mountain-weather/place-webcams';
import { webcams, type WebcamDef } from '@/lib/mountain-weather/webcam-registry';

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

export function nearestPlaceToWebcam(webcam: WebcamDef, places: MountainPlace[] = allMountainPlaces()): WebcamNearestPlace | null {
  const pos = webcamPosition(webcam);
  if (!pos) return null;
  let best: WebcamNearestPlace | null = null;
  for (const place of places) {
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
export function linkedPlaceIdsForWebcam(webcamId: string, _all: WebcamDef[] = webcams()): string[] {
  const ids: string[] = [];
  for (const place of allMountainPlaces()) {
    const final = mergeWebcamsForPlace(place.id, place);
    if (final.some((w) => w.id === webcamId)) ids.push(place.id);
  }
  return ids.sort();
}

export function auditWebcamPlaces(all: WebcamDef[] = webcams()): WebcamPlaceAuditRow[] {
  // Resolve each place once, rather than repeating the complete station/place
  // matching pass for every camera in the expanded directory.
  const placesByCamera = new Map<string, string[]>();
  for (const place of allMountainPlaces()) {
    for (const webcam of mergeWebcamsForPlace(place.id, place, all)) {
      const ids = placesByCamera.get(webcam.id) ?? [];
      ids.push(place.id);
      placesByCamera.set(webcam.id, ids);
    }
  }
  return all.map((webcam) => {
    const linkedPlaceIds = (placesByCamera.get(webcam.id) ?? []).sort();
    const nearest = nearestPlaceToWebcam(webcam);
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
  });
}