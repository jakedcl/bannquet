import { loadMountainConditionsReport, type MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import { stationsForPlace, stationIdsToRead, type PlacePoint, type PlaceStations } from '@/lib/mountain-weather/place-stations';
import { loadWebcamAvailabilityMap } from '@/lib/mountain-weather/webcam-availability';
import {
  loadWebcamEmbedMedia,
  webcamNeedsIngestMedia,
  type WebcamEmbedMedia,
} from '@/lib/mountain-weather/webcam-embed-load';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import { webcamsForPlace } from '@/lib/mountain-weather/webcams.server';

export type { WebcamEmbedMedia };

export type PlaceWebcamLive = {
  webcam: WebcamDef;
  media: WebcamEmbedMedia;
};

export type PlaceLiveData = {
  /** Which stations this place shows, and how far and how much higher or lower each is. */
  stations: PlaceStations;
  /** The newest reading for each shown station, by station id. A missing id means it is not reporting right now. */
  readings: Record<string, MeasuredStation>;
  /** Sources that did not answer at all (for example the whole Mount Washington Observatory mesonet). */
  unavailable: string[];
  webcams: PlaceWebcamLive[];
};

/**
 * Everything the Now tab shows for a place. The stations are matched by place-stations.ts; their readings come from
 * the same loader as the Stations table, so a station reads the same on both pages.
 */
export async function readPlaceLive(place: PlacePoint & { id: string }): Promise<PlaceLiveData> {
  const stations = await stationsForPlace(place);
  const placeWebcams = await webcamsForPlace(place.id);
  const [report, availabilityMap, ...mediaResults] = await Promise.all([
    loadMountainConditionsReport({ only: new Set(stationIdsToRead(stations)), storedFallback: true }),
    loadWebcamAvailabilityMap(),
    ...placeWebcams.map((w) => (webcamNeedsIngestMedia(w) ? loadWebcamEmbedMedia(w) : Promise.resolve(null))),
  ]);
  const readings: Record<string, MeasuredStation> = {};
  for (const reading of report.stations) readings[reading.stationId] = reading;
  let mediaIndex = 0;
  const webcams: PlaceWebcamLive[] = placeWebcams
    .map((webcam) => {
      const media = webcamNeedsIngestMedia(webcam) ? mediaResults[mediaIndex++] ?? null : null;
      return { webcam, media };
    })
    // Hide verified-down embeds on the Now tab; unknown stays visible.
    .filter((row) => availabilityMap.get(row.webcam.id)?.state !== 'down');
  return { stations, readings, unavailable: report.unavailable, webcams };
}