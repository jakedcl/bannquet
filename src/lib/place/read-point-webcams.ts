import type { WebcamAvailability } from '@/lib/mountain-weather/webcam-availability';
import { webcamCatalog } from '@/lib/catalog/load-webcams.server';
import { loadWebcamAvailabilityMap } from '@/lib/mountain-weather/webcam-availability.server';
import {
  loadWebcamEmbedMedia,
  webcamNeedsIngestMedia,
  type WebcamEmbedMedia,
} from '@/lib/mountain-weather/webcam-embed-load';
import { explicitWebcamsForPlace, mergeWebcamsForPlace } from '@/lib/mountain-weather/place-webcams';
import type { PlacePoint } from '@/lib/mountain-weather/place-stations';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import { resolveWebcamPlacePoint, webcamPlaceIdAliases } from '@/lib/place/resolve-webcam-place-point';

export type { WebcamEmbedMedia };

export type PointWebcamLive = {
  webcam: WebcamDef;
  media: WebcamEmbedMedia;
  availability: WebcamAvailability | null;
};

async function webcamsForPlaceAliases(placeId: string, place: PlacePoint | null): Promise<WebcamDef[]> {
  const catalog = await webcamCatalog();
  const seen = new Set<string>();
  const out: WebcamDef[] = [];
  for (const alias of webcamPlaceIdAliases(placeId)) {
    const batch = place ? await mergeWebcamsForPlace(alias, place, catalog) : explicitWebcamsForPlace(alias, catalog);
    for (const cam of batch) {
      if (seen.has(cam.id)) continue;
      seen.add(cam.id);
      out.push(cam);
    }
  }
  return out;
}

/** Webcams for mountain or fishing place routes that share one resolver. */
export async function readPointWebcams(
  placeId: string,
  coords?: { lat: number; lng: number; elevationFt?: number | null; isBase?: boolean },
): Promise<PointWebcamLive[]> {
  const place = await resolveWebcamPlacePoint(placeId, coords);
  const placeWebcams = await webcamsForPlaceAliases(placeId, place);
  if (placeWebcams.length === 0) return [];

  const [availabilityMap, ...mediaResults] = await Promise.all([
    loadWebcamAvailabilityMap(),
    ...placeWebcams.map((w) => (webcamNeedsIngestMedia(w) ? loadWebcamEmbedMedia(w) : Promise.resolve(null))),
  ]);
  let mediaIndex = 0;
  return placeWebcams
    .map((webcam) => {
      const media = webcamNeedsIngestMedia(webcam) ? mediaResults[mediaIndex++] ?? null : null;
      return { webcam, media, availability: availabilityMap.get(webcam.id) ?? null };
    })
    .filter((row) => availabilityMap.get(row.webcam.id)?.state !== 'down');
}