import { tideStationCatalog } from '@/lib/fishing/tide-station-catalog.server';
import {
  nearestSensorFrom,
  placeFromStations,
  stationFromParamIn,
  type SaltwaterPlace,
  type SensorStation,
} from '@/lib/fishing/saltwater-place';

export async function placeFromCatalogRows(id: string): Promise<SaltwaterPlace | null> {
  return placeFromStations(await tideStationCatalog(), id);
}

export async function stationFromParamCatalog(raw: string | undefined): Promise<SaltwaterPlace | null> {
  return stationFromParamIn(await tideStationCatalog(), raw);
}

export async function nearestSensorCatalog(
  lat: number,
  lon: number,
  placeId?: string,
): Promise<SensorStation[]> {
  return nearestSensorFrom(await tideStationCatalog(), lat, lon, placeId);
}
