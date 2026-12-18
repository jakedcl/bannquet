import { loadMountainConditionsReport, type MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import { stationsForPlace, stationIdsToRead, type PlacePoint, type PlaceStations } from '@/lib/mountain-weather/place-stations';
import { readAscrWhitefaceTimelapse } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import type { AscrWhitefaceTimelapse } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import { nysmCamFromSourceId, readNysmCam } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import type { NysmCamStill } from '@/lib/mountain-weather/readers/nys-mesonet-cam';
import type { SourceResult } from '@/lib/mountain-weather/source-types';
import type { WebcamDef } from '@/lib/mountain-weather/webcam-def';
import { webcamsForPlace } from '@/lib/mountain-weather/webcams.server';

export type WebcamEmbedMedia = SourceResult<AscrWhitefaceTimelapse | NysmCamStill> | null;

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

async function loadWebcamMedia(webcam: WebcamDef): Promise<PlaceWebcamLive['media']> {
  if (webcam.sourceId === 'uasrc-whiteface-timelapse') return readAscrWhitefaceTimelapse();
  const cam = nysmCamFromSourceId(webcam.sourceId);
  if (cam) return readNysmCam(cam.stid, cam.network);
  return null;
}

function webcamNeedsMedia(webcam: WebcamDef): boolean {
  return webcam.presentation === 'embed-mp4' || webcam.presentation === 'embed-image';
}

/**
 * Everything the Live tab shows for a place. The stations are matched by place-stations.ts; their readings come from
 * the same loader as the Stations table, so a station reads the same on both pages.
 */
export async function readPlaceLive(place: PlacePoint & { id: string }): Promise<PlaceLiveData> {
  const stations = await stationsForPlace(place);
  const placeWebcams = await webcamsForPlace(place.id);
  const [report, ...mediaResults] = await Promise.all([
    loadMountainConditionsReport({ only: new Set(stationIdsToRead(stations)), storedFallback: true }),
    ...placeWebcams.map((w) => (webcamNeedsMedia(w) ? loadWebcamMedia(w) : Promise.resolve(null))),
  ]);
  const readings: Record<string, MeasuredStation> = {};
  for (const reading of report.stations) readings[reading.stationId] = reading;
  let mediaIndex = 0;
  const webcams: PlaceWebcamLive[] = placeWebcams.map((webcam) => {
    const media = webcamNeedsMedia(webcam) ? mediaResults[mediaIndex++] ?? null : null;
    return { webcam, media };
  });
  return { stations, readings, unavailable: report.unavailable, webcams };
}