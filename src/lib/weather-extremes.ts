import { unstable_cache } from 'next/cache';
import { loadMountainConditionsReport } from '@/lib/mountain-weather/measured-conditions';
import { describeStation, type StationSource, type StationTag } from '@/lib/mountain-weather/stations';
import type { NotReportingEntry } from '@/lib/mountain-weather/not-reporting';
import type { StoredReason } from '@/lib/mountain-weather/station-store-merge';
import { saveStationReadings } from '@/lib/mountain-weather/station-store';

export type ExtremeStat = {
  label: string;
  value: string;
  /** The station the reading is from, named for where it is: "Mount Washington · summit, 6,262 ft". */
  location: string;
  stationId?: string;
  ageMinutes?: number | null;
  /** `value` split for cards: the main number, and a second line such as "gusts 55". */
  valueMain?: string;
  valueNote?: string;
  /** The station's name alone, and what kind of station it is ("summit, 6,262 ft"). */
  stationName?: string;
  stationKind?: string;
  /** Other readings the same station sent ("From NW", "Humidity 58%"). Only what the station reported; never calculated. */
  extras?: string[];
  /** On the observer snow report: the deepest live snow-sensor reading, with its own station and age. */
  sensorSnow?: { value: string; stationName: string; stationId: string; ageMinutes?: number | null };
};

/** One live reading from one weather station. */
export type ExtremeStation = {
  /** Where the reading comes from: the National Weather Service or the Mount Washington Observatory mesonet, or the New York State Mesonet. */
  source?: StationSource;
  /** A page where this station's reading can be checked. */
  sourceUrl?: string;
  stationId: string;
  name: string;
  tag: StationTag;
  state: string;
  elevationFt: number | null;
  temperature: number | null;
  /** The station's own feels-like (wind chill or heat index) when it reports one. Never calculated here. */
  windChill: number | null;
  windSpeed: number | null;
  windGust: number | null;
  /** Snow depth on the ground in inches, from a snow sensor; null when the station has none. */
  snowDepthIn?: number | null;
  /** Road weather stations only: pavement and subsurface temperature and the road surface, as the station reports them. */
  road?: import('@/lib/mountain-weather/measured-conditions').RoadReading;
  /** The other table columns (humidity, pressure, soil and so on). A key is missing when the station did not send it. */
  columns?: import('@/lib/mountain-weather/station-columns').ColumnValues;
  ageMinutes?: number | null;
  /** Old enough that it is not "right now"; shown greyed out, never in the headline numbers. */
  stale?: boolean;
  /** A once-a-day report from a volunteer observer: its own headline line, never mixed into the live numbers. */
  observer?: boolean;
  /** The source gives no time for the reading; shown without an age and never in the headline numbers. */
  undated?: boolean;
  /** The station's last saved reading, shown because the live load had none. Always stale; never in the headline numbers. */
  fromStore?: boolean;
  fromStoreReason?: StoredReason;
};

export type ExtremeReport = {
  success: boolean;
  stats: ExtremeStat[];
  stations: ExtremeStation[];
  /** Names of stations that did not report. */
  missing?: string[];
  /** The same stations, each with its station id and the reason in plain words. */
  notReporting?: NotReportingEntry[];
  /** Whole sources that did not answer. */
  unavailable?: string[];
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
/** The snow headline needs at least this many stations with a snow sensor reporting. */
export const MIN_SNOW_STATIONS = 5;

/** A reading older than this does not get to claim "right now" in the headline numbers. */
export const HEADLINE_MAX_AGE_MINUTES = 90;

const COMPASS_POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

/** Degrees the wind blows from → "NW". A unit change only; the degrees are the station's. */
export function compassPoint(degrees: number): string {
  return COMPASS_POINTS[Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16];
}

function humidityExtra(s: ExtremeStation): string[] | undefined {
  const h = s.columns?.humidity;
  return h != null ? [`Humidity ${Math.round(h)}%`] : undefined;
}

export function extremeStatsFromStations(all: ExtremeStation[]): ExtremeStat[] {
  if (all.length === 0) return [];
  // Prefer fresh readings. If every station is old, rank them anyway; each line shows its age.
  const dated = all.filter((s) => !s.undated && !s.observer && !s.fromStore);
  const fresh = dated.filter((s) => !s.stale && (s.ageMinutes == null || s.ageMinutes <= HEADLINE_MAX_AGE_MINUTES));
  const stations = fresh.length > 0 ? fresh : dated.filter((s) => !s.stale);
  if (stations.length === 0) return [];

  const gust = (s: ExtremeStation) => (s.windGust != null && s.windGust > 0 ? s.windGust : null);
  const peakWind = (s: ExtremeStation) => Math.max(s.windSpeed ?? 0, gust(s) ?? 0);

  // On an exact tie the newer reading wins, so list order never decides a headline.
  const newer = (a: ExtremeStation, b: ExtremeStation) => (a.ageMinutes ?? Infinity) < (b.ageMinutes ?? Infinity);
  const beats = (a: number, b: number, curr: ExtremeStation, max: ExtremeStation, higherWins = true) =>
    a === b ? newer(curr, max) : higherWins ? a > b : a < b;

  const windiest = stations.reduce((max, curr) => (beats(peakWind(curr), peakWind(max), curr, max) ? curr : max), stations[0]);
  const withTemp = stations.filter((s): s is ExtremeStation & { temperature: number } => s.temperature != null);
  const warmest = withTemp.reduce<(typeof withTemp)[number] | null>((max, curr) => (!max || beats(curr.temperature, max.temperature, curr, max) ? curr : max), null);
  const coldest = withTemp.reduce<(typeof withTemp)[number] | null>((min, curr) => (!min || beats(curr.temperature, min.temperature, curr, min, false) ? curr : min), null);

  const at = (s: ExtremeStation) => {
    const location = describeStation(s);
    const prefix = `${s.name} · `;
    return {
      location,
      stationId: s.stationId,
      ageMinutes: s.ageMinutes,
      stationName: s.name,
      stationKind: location.startsWith(prefix) ? location.slice(prefix.length) : undefined,
    };
  };
  const windGust = gust(windiest);

  const sustained = windiest.windSpeed;
  const windValue =
    sustained == null
      ? `gusts ${windGust} mph`
      : windGust != null && windGust > sustained
        ? `${sustained} mph, gusts ${windGust}`
        : `${sustained} mph`;

  const windMain = sustained == null ? `${windGust} mph` : `${sustained} mph`;
  const windNote = sustained == null ? 'gusts only' : windGust != null && windGust > sustained ? `gusts ${windGust}` : undefined;

  const dir = windiest.columns?.windDir;
  const windExtras = [
    dir != null ? `From ${compassPoint(dir)}` : null,
    windiest.windChill != null ? `feels like ${windiest.windChill}°` : null,
  ].filter((x): x is string => x != null);

  const out: ExtremeStat[] = [
    {
      label: 'HIGHEST WIND',
      value: windValue,
      valueMain: windMain,
      valueNote: windNote,
      extras: windExtras.length ? [windExtras.join(' · ')] : undefined,
      ...at(windiest),
    },
  ];
  if (warmest) out.push({ label: 'HIGHEST TEMP', value: `${warmest.temperature}°F`, valueMain: `${warmest.temperature}°F`, extras: humidityExtra(warmest), ...at(warmest) });
  if (coldest) out.push({ label: 'LOWEST TEMP', value: `${coldest.temperature}°F`, valueMain: `${coldest.temperature}°F`, extras: humidityExtra(coldest), ...at(coldest) });

  // Snow depth, from stations that have a snow sensor (not observers' daily reports). Only shown when enough stations measure it to mean something.
  let sensorSnow: ExtremeStat['sensorSnow'];
  const snowStations = stations.filter((s): s is ExtremeStation & { snowDepthIn: number } => s.snowDepthIn != null);
  if (snowStations.length >= MIN_SNOW_STATIONS) {
    const deepest = snowStations.reduce((max, curr) => (beats(curr.snowDepthIn, max.snowDepthIn, curr, max) ? curr : max), snowStations[0]);
    if (deepest.snowDepthIn > 0) {
      const depth = `${Math.round(deepest.snowDepthIn * 10) / 10} in`;
      out.push({ label: 'DEEPEST SNOW', value: depth, valueMain: depth, ...at(deepest) });
      sensorSnow = { value: depth, stationName: deepest.name, stationId: deepest.stationId, ageMinutes: deepest.ageMinutes };
    } else {
      out.push({ label: 'DEEPEST SNOW', value: 'No snow', location: `at any of the ${snowStations.length} stations that measure it` });
    }
  }

  // Observers (people, once a day): their own line, so a morning report is never ranked against a live sensor.
  const observed = all.filter((s): s is ExtremeStation & { snowDepthIn: number } => Boolean(s.observer) && !s.stale && s.snowDepthIn != null && s.snowDepthIn > 0);
  if (observed.length > 0) {
    const deepest = observed.reduce((max, curr) => (beats(curr.snowDepthIn, max.snowDepthIn, curr, max) ? curr : max), observed[0]);
    const depth = `${Math.round(deepest.snowDepthIn * 10) / 10} in`;
    out.push({ label: 'DEEPEST SNOW, OBSERVER REPORT', value: depth, valueMain: depth, sensorSnow, ...at(deepest) });
  }
  return out;
}

const STATIONS_REPORT_SECONDS = 300;

/**
 * The full load, cached for five minutes. On each refresh it also saves every fresh reading as that station's last good
 * reading (station-store.ts), and fills stations that did not report from theirs. Both steps are skipped quietly when
 * there is no database. The save runs here, inside the cached refresh, so it happens at most once per refresh window
 * and never on a cache hit.
 */
const loadCachedMountainConditionsReport = unstable_cache(
  async () => {
    const report = await loadMountainConditionsReport({ storedFallback: true });
    await saveStationReadings(report.stations);
    return report;
  },
  ['mwx-stations-report-v2'],
  { revalidate: STATIONS_REPORT_SECONDS, tags: ['weather-stations'] },
);

export async function loadWeatherExtremes(): Promise<ExtremeReport> {
  const report = await loadCachedMountainConditionsReport();
  const stations: ExtremeStation[] = report.stations.map((s) => ({
    source: s.source,
    sourceUrl: s.sourceUrl,
    stationId: s.stationId,
    name: s.name,
    tag: s.tag,
    state: s.state,
    elevationFt: s.elevationFt,
    temperature: s.temperature,
    windChill: s.windChill,
    windSpeed: s.windSpeed,
    windGust: s.windGust,
    snowDepthIn: s.snowDepthIn,
    road: s.road,
    columns: s.columns,
    observer: s.observer,
    ageMinutes: s.ageMinutes,
    stale: s.stale,
    undated: s.undated,
    fromStore: s.fromStore,
    fromStoreReason: s.fromStoreReason,
  }));

  return {
    success: report.success,
    stats: extremeStatsFromStations(stations),
    stations,
    missing: report.missing,
    notReporting: report.notReporting,
    unavailable: report.unavailable,
    error: report.error,
    attempted: report.attempted,
    succeeded: report.succeeded,
    failed: report.failed,
  };
}
