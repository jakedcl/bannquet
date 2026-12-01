import { loadMountainConditionsReport, type MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import { stationsForPlace, stationIdsToRead, type PlacePoint, type PlaceStations } from '@/lib/mountain-weather/place-stations';
import { stationBindingForPlace } from '@/lib/mountain-weather/station-bindings';
import { readAscrWhitefaceTimelapse, type AscrWhitefaceTimelapse } from '@/lib/mountain-weather/readers/asrc-whiteface-timelapse';
import type { SourceResult } from '@/lib/mountain-weather/source-types';

export type PlaceLiveData = {
  /** Which stations this place shows, and how far and how much higher or lower each is. */
  stations: PlaceStations;
  /** The newest reading for each shown station, by station id. A missing id means it is not reporting right now. */
  readings: Record<string, MeasuredStation>;
  /** Sources that did not answer at all (for example the whole Mount Washington Observatory mesonet). */
  unavailable: string[];
  /** Whiteface summit timelapse (UAlbany), for the four places that show it. Moves to webcams later. */
  whitefaceTimelapse: SourceResult<AscrWhitefaceTimelapse> | null;
};

/**
 * Everything the Live tab shows for a place. The stations are matched by place-stations.ts; their readings come from
 * the same loader as the Stations table, so a station reads the same on both pages.
 */
export async function readPlaceLive(place: PlacePoint & { id: string }): Promise<PlaceLiveData> {
  const stations = stationsForPlace(place);
  const wantsTimelapse = stationBindingForPlace(place.id)?.asrcTimelapse === true;
  const [report, whitefaceTimelapse] = await Promise.all([
    loadMountainConditionsReport({ only: new Set(stationIdsToRead(stations)) }),
    wantsTimelapse ? readAscrWhitefaceTimelapse() : Promise.resolve(null),
  ]);
  const readings: Record<string, MeasuredStation> = {};
  for (const reading of report.stations) readings[reading.stationId] = reading;
  return { stations, readings, unavailable: report.unavailable, whitefaceTimelapse };
}
