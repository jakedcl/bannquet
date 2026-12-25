import { tideStationCatalog } from '@/lib/fishing/tide-station-catalog.server';
import { tideStationRowsFrom, type TideStationRow } from '@/lib/mountain-weather/water-stations';

/** Live NOAA tide stations for the Conditions Tides tab, from catalog rows. */
export async function tideStationRowsCatalog(): Promise<TideStationRow[]> {
  return tideStationRowsFrom(await tideStationCatalog());
}
