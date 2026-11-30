import { loadMountainConditionsReport } from '@/lib/mountain-weather/measured-conditions';
import { describeStation, type StationTag } from '@/lib/mountain-weather/conditions-stations';

export type ExtremeStat = {
  label: string;
  value: string;
  /** The station the reading is from, named for where it is: "Mount Washington · summit, 6,262 ft". */
  location: string;
  stationId?: string;
  ageMinutes?: number | null;
};

/** One live reading from one weather station. */
export type ExtremeStation = {
  stationId: string;
  name: string;
  tag: StationTag;
  state: string;
  elevationFt: number | null;
  temperature: number;
  windChill: number;
  windSpeed: number;
  windGust: number | null;
  ageMinutes?: number | null;
};

export type ExtremeReport = {
  success: boolean;
  /** True when measured stations failed but place forecast lines still loaded. */
  partial?: boolean;
  stats: ExtremeStat[];
  stations: ExtremeStation[];
  /** Names of stations that did not report. */
  missing?: string[];
  glances?: import('@/lib/mountain-weather/hub-glance').HubGlance[];
  error?: string;
  attempted: number;
  succeeded: number;
  failed: number;
};

/**
 * The three headline numbers, each named for the station it came from. Every
 * station counts, whatever it is (a summit, an airport, a town): the label
 * says which, so a valley reading is never passed off as a mountain's.
 */
export function extremeStatsFromStations(stations: ExtremeStation[]): ExtremeStat[] {
  if (stations.length === 0) return [];

  const gust = (s: ExtremeStation) => (s.windGust != null && s.windGust > 0 ? s.windGust : null);
  const peakWind = (s: ExtremeStation) => Math.max(s.windSpeed, gust(s) ?? 0);

  const windiest = stations.reduce((max, curr) => (peakWind(curr) > peakWind(max) ? curr : max), stations[0]);
  const warmest = stations.reduce((max, curr) => (curr.temperature > max.temperature ? curr : max), stations[0]);
  const coldest = stations.reduce((min, curr) => (curr.windChill < min.windChill ? curr : min), stations[0]);

  const at = (s: ExtremeStation) => ({ location: describeStation(s), stationId: s.stationId, ageMinutes: s.ageMinutes });
  const windGust = gust(windiest);

  return [
    {
      label: 'HIGHEST WIND',
      value: windGust != null && windGust > windiest.windSpeed ? `${windiest.windSpeed} mph, gusts ${windGust}` : `${windiest.windSpeed} mph`,
      ...at(windiest),
    },
    { label: 'HIGHEST TEMP', value: `${warmest.temperature}°F`, ...at(warmest) },
    { label: 'COLDEST FEELS-LIKE', value: `${coldest.windChill}°F`, ...at(coldest) },
  ];
}

export async function loadWeatherExtremes(): Promise<ExtremeReport> {
  const report = await loadMountainConditionsReport();
  const stations: ExtremeStation[] = report.stations.map((s) => ({
    stationId: s.stationId,
    name: s.name,
    tag: s.tag,
    state: s.state,
    elevationFt: s.elevationFt,
    temperature: s.temperature,
    windChill: s.windChill,
    windSpeed: s.windSpeed,
    windGust: s.windGust,
    ageMinutes: s.ageMinutes,
  }));

  return {
    success: report.success,
    partial: report.partial,
    stats: extremeStatsFromStations(stations),
    stations,
    missing: report.missing,
    glances: report.glances,
    error: report.error,
    attempted: report.attempted,
    succeeded: report.succeeded,
    failed: report.failed,
  };
}
