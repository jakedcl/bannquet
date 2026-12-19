import type { StationsDirectoryPin } from '@/lib/mountain-weather/stations-directory-map';
import { stationKind } from '@/lib/mountain-weather/station-kinds';
import { stationLocation } from '@/lib/mountain-weather/station-locations';
import { stationPagePath } from '@/lib/mountain-weather/station-links';
import type { ExtremeStation } from '@/lib/weather-extremes';

const WEATHER_PIN_COLOR = '#5c4033';

/** Weather station pins for the stations directory map (server-only; reads Postgres catalog). */
export async function weatherStationPins(stations: ExtremeStation[]): Promise<StationsDirectoryPin[]> {
  const pins: StationsDirectoryPin[] = [];
  for (const station of stations) {
    const loc = await stationLocation(station.stationId);
    if (!loc) continue;
    pins.push({
      rowId: station.stationId,
      name: station.name,
      href: stationPagePath(station.stationId),
      lat: loc.lat,
      lng: loc.lon,
      subtitle: stationKind(station),
      state: station.state || null,
      color: WEATHER_PIN_COLOR,
    });
  }
  return pins;
}