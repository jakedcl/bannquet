import { unstable_cache } from 'next/cache';
import { rememberTtl } from '@/lib/ttl-memo';
import { loadMountainConditionsReport, type MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import { describeStation, type StationSource, type StationTag } from '@/lib/mountain-weather/stations';
import type { NotReportingEntry } from '@/lib/mountain-weather/not-reporting';
import type { StoredReason } from '@/lib/mountain-weather/station-store-merge';
import { saveStationReadings } from '@/lib/mountain-weather/station-store';
import { headlineWindowMinutes } from '@/lib/mountain-weather/freshness-cutoffs';
import { observationAgeMinutes, type ScalarFieldKey } from '@/lib/mountain-weather/station-scalars';
import { plausibleWind } from '@/lib/mountain-weather/wind-plausibility';

export type ExtremeStat = {
  label: string;
  value: string;
  /** The station the reading is from, named for where it is: "Mount Washington · summit, 6,262 ft". */
  location: string;
  stationId?: string;
  ageMinutes?: number | null;
  /** When the number shown was observed (ISO). The page works the age out from this at display time, so a cached response does not understate it. */
  observedAt?: string | null;
  /** `value` split for cards: the main number, and a second line such as "gusts 55". */
  valueMain?: string;
  valueNote?: string;
  /** The station's name alone, and what kind of station it is ("summit, 6,262 ft"). */
  stationName?: string;
  stationKind?: string;
  /** Other readings the same station sent ("From NW", "Humidity 58%"). Only what the station reported; never calculated. */
  extras?: string[];
  /** On the observer snow report: the deepest live snow-sensor reading, with its own station and age. */
  sensorSnow?: { value: string; stationName: string; stationId: string; ageMinutes?: number | null; observedAt?: string | null };
  /** On the lowest-temp card: the lowest wind chill a station itself reported, with its own station and age. Never calculated. */
  lowestWindChill?: { value: string; stationName: string; stationId: string; ageMinutes?: number | null; observedAt?: string | null };
};

/** One live reading from one weather station. */
export type ExtremeStation = {
  /** Where the reading comes from: the National Weather Service or the Mount Washington Observatory mesonet, or the New York State Mesonet. */
  source?: StationSource;
  /** A page where this station's reading can be checked. */
  sourceUrl?: string;
  /** Merged co-op / NOHRSC pair: second NOAA feed credit. */
  sourceAlso?: { label: string; href: string };
  stationId: string;
  name: string;
  tag: StationTag;
  state: string;
  elevationFt: number | null;
  temperature: number | null;
  /** The station's own feels-like (wind chill or heat index) when it reports one. Never calculated here. */
  windChill: number | null;
  /** A wind chill the station itself reported (not a heat index or generic feels-like). Never calculated here. */
  reportedWindChill?: number | null;
  windSpeed: number | null;
  windGust: number | null;
  /** Snow depth on the ground in inches, from a snow sensor; null when the station has none. */
  snowDepthIn?: number | null;
  /** Road weather stations only: pavement and subsurface temperature and the road surface, as the station reports them. */
  road?: import('@/lib/mountain-weather/measured-conditions').RoadReading;
  /** The other table columns (humidity, pressure, soil and so on). A key is missing when the station did not send it. */
  columns?: import('@/lib/mountain-weather/station-columns').ColumnValues;
  ageMinutes?: number | null;
  /** When the station's data was observed (ISO). The page can work out the age from this, so a cached page does not understate it. */
  observedAt?: string | null;
  /** Each number's own age in minutes, when it is older than the row's (an earlier report filled it in). Missing means the row's age. */
  fieldAgeMinutes?: Partial<Record<ScalarFieldKey, number>>;
  /** Each number's own observation time (ISO), the same numbers as `fieldAgeMinutes` plus those at the row's time. */
  fieldObservedAt?: Partial<Record<ScalarFieldKey, string>>;
  /** Numbers the source's quality control marked failed, questioned or bad. Never in the headline numbers. */
  unverified?: ScalarFieldKey[];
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

// How old a reading may be and still count in the headline numbers is per source: headlineWindowMinutes()
// in freshness-cutoffs.ts (a 5-minute mesonet cannot claim "right now" at 90 minutes).

const COMPASS_POINTS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

/** Degrees the wind blows from → "NW". A unit change only; the degrees are the station's. */
export function compassPoint(degrees: number): string {
  return COMPASS_POINTS[Math.round((((degrees % 360) + 360) % 360) / 22.5) % 16];
}

function humidityExtra(s: ExtremeStation): string[] | undefined {
  const h = s.columns?.humidity;
  return h != null ? [`Humidity ${Math.round(h)}%`] : undefined;
}

/**
 * The station as the headline may use it. Each number counts only if its own time is inside the source's headline
 * window and the source's quality control did not fail it, so a gust filled in from an earlier report, or flagged bad,
 * never ranks. `windAge` and `tempAge` are the ages of the numbers actually used, which is what the stat shows.
 */
type Eligible = ExtremeStation & { windAge: number | null; tempAge: number | null; chillAge: number | null; windAt: string | null; tempAt: string | null; chillAt: string | null };

function eligibleForHeadline(s: ExtremeStation): Eligible {
  const window = headlineWindowMinutes(s.source);
  const usable = (key: ScalarFieldKey): { ok: boolean; age: number | null; at: string | null } => {
    const age = s.fieldAgeMinutes?.[key] ?? s.ageMinutes ?? null;
    const ok = !s.unverified?.includes(key) && (age === null || age <= window);
    return { ok, age, at: s.fieldObservedAt?.[key] ?? s.observedAt ?? null };
  };
  /** The oldest of the times used: the stat is only as new as its oldest number. */
  const oldest = (times: Array<string | null>): string | null => {
    const known = times.filter((t): t is string => t !== null);
    return known.length > 0 ? known.reduce((a, b) => (Date.parse(a) <= Date.parse(b) ? a : b)) : null;
  };
  const speed = s.windSpeed != null ? usable('windSpeed') : null;
  const gust = s.windGust != null ? usable('windGust') : null;
  const temp = s.temperature != null ? usable('temperature') : null;
  const chill = s.windChill != null ? usable('windChill') : null;
  const reportedChill = s.reportedWindChill != null ? usable('windChill') : null;
  const wind = plausibleWind(speed?.ok ? s.windSpeed : null, gust?.ok ? s.windGust : null);
  const windSpeed = wind.windSpeed;
  const windGust = wind.windGust;
  const ages = [windSpeed != null ? speed?.age : null, windGust != null ? gust?.age : null].filter((a): a is number => a !== null);
  return {
    ...s,
    windSpeed,
    windGust,
    temperature: temp?.ok ? s.temperature : null,
    windChill: chill?.ok ? s.windChill : null,
    reportedWindChill: reportedChill?.ok ? s.reportedWindChill : null,
    windAge: ages.length > 0 ? Math.max(...ages) : (s.ageMinutes ?? null),
    tempAge: temp?.age ?? s.ageMinutes ?? null,
    chillAge: reportedChill?.age ?? s.ageMinutes ?? null,
    windAt: oldest([windSpeed != null ? speed?.at ?? null : null, windGust != null ? gust?.at ?? null : null]) ?? s.observedAt ?? null,
    tempAt: temp?.at ?? s.observedAt ?? null,
    chillAt: reportedChill?.at ?? s.observedAt ?? null,
  };
}

export function extremeStatsFromStations(all: ExtremeStation[]): ExtremeStat[] {
  if (all.length === 0) return [];
  // Only fresh, dated readings: a stale row, an undated one, an observer or a saved reading never ranks (their
  // own lines carry their age). Then each number is checked on its own (eligibleForHeadline).
  const dated = all.filter((s) => !s.undated && !s.observer && !s.fromStore && !s.stale);
  if (dated.length === 0) return [];
  // A row past its source's window never claims "right now", even when no row is inside one (then there is no headline).
  const stations = dated
    .filter((s) => s.ageMinutes == null || s.ageMinutes <= headlineWindowMinutes(s.source))
    .map(eligibleForHeadline);
  if (stations.length === 0) return [];

  const gust = (s: ExtremeStation) => (s.windGust != null && s.windGust > 0 ? s.windGust : null);
  const peakWind = (s: ExtremeStation) => Math.max(s.windSpeed ?? 0, gust(s) ?? 0);

  // On an exact tie the newer reading wins, so list order never decides a headline.
  const newer = (a: ExtremeStation, b: ExtremeStation) => (a.ageMinutes ?? Infinity) < (b.ageMinutes ?? Infinity);
  const beats = (a: number, b: number, curr: ExtremeStation, max: ExtremeStation, higherWins = true) =>
    a === b ? newer(curr, max) : higherWins ? a > b : a < b;

  const windStations = stations.filter((s) => s.windSpeed != null || s.windGust != null);
  const windiest = windStations.length > 0 ? windStations.reduce((max, curr) => (beats(peakWind(curr), peakWind(max), curr, max) ? curr : max), windStations[0]) : null;
  const withTemp = stations.filter((s): s is Eligible & { temperature: number } => s.temperature != null);
  const warmest = withTemp.reduce<(typeof withTemp)[number] | null>((max, curr) => (!max || beats(curr.temperature, max.temperature, curr, max) ? curr : max), null);
  const coldest = withTemp.reduce<(typeof withTemp)[number] | null>((min, curr) => (!min || beats(curr.temperature, min.temperature, curr, min, false) ? curr : min), null);

  /** The station for a stat. The age is that of the number shown, not just the station's newest report. */
  const at = (s: ExtremeStation, age: number | null | undefined = s.ageMinutes, observedAt: string | null | undefined = s.observedAt) => {
    const location = describeStation(s);
    const prefix = `${s.name} · `;
    return {
      location,
      stationId: s.stationId,
      ageMinutes: age,
      observedAt,
      stationName: s.name,
      stationKind: location.startsWith(prefix) ? location.slice(prefix.length) : undefined,
    };
  };
  const out: ExtremeStat[] = [];
  if (windiest) {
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

    out.push({
      label: 'HIGHEST WIND',
      value: windValue,
      valueMain: windMain,
      valueNote: windNote,
      extras: windExtras.length ? [windExtras.join(' · ')] : undefined,
      ...at(windiest, windiest.windAge, windiest.windAt),
    });
  }
  const withChill = stations.filter((s): s is Eligible & { reportedWindChill: number } => s.reportedWindChill != null);
  const chilliest = withChill.length > 0 ? withChill.reduce((min, curr) => (beats(curr.reportedWindChill, min.reportedWindChill, curr, min, false) ? curr : min), withChill[0]) : null;
  const lowestWindChill: ExtremeStat['lowestWindChill'] = chilliest
    ? {
        value: `${chilliest.reportedWindChill}°F`,
        stationName: chilliest.name,
        stationId: chilliest.stationId,
        ageMinutes: chilliest.chillAge,
        ...(chilliest.chillAt ? { observedAt: chilliest.chillAt } : {}),
      }
    : undefined;

  if (warmest) out.push({ label: 'HIGHEST TEMP', value: `${warmest.temperature}°F`, valueMain: `${warmest.temperature}°F`, extras: humidityExtra(warmest), ...at(warmest, warmest.tempAge, warmest.tempAt) });
  if (coldest) out.push({ label: 'LOWEST TEMP', value: `${coldest.temperature}°F`, valueMain: `${coldest.temperature}°F`, extras: humidityExtra(coldest), lowestWindChill, ...at(coldest, coldest.tempAge, coldest.tempAt) });

  // Snow depth, from stations that have a snow sensor (not observers' daily reports). Only shown when enough stations measure it to mean something.
  let sensorSnow: ExtremeStat['sensorSnow'];
  const snowStations = stations.filter((s): s is Eligible & { snowDepthIn: number } => s.snowDepthIn != null);
  if (snowStations.length >= MIN_SNOW_STATIONS) {
    const deepest = snowStations.reduce((max, curr) => (beats(curr.snowDepthIn, max.snowDepthIn, curr, max) ? curr : max), snowStations[0]);
    if (deepest.snowDepthIn > 0) {
      const depth = `${Math.round(deepest.snowDepthIn * 10) / 10} in`;
      out.push({ label: 'DEEPEST SNOW', value: depth, valueMain: depth, ...at(deepest) });
      sensorSnow = { value: depth, stationName: deepest.name, stationId: deepest.stationId, ageMinutes: deepest.ageMinutes, ...(deepest.observedAt ? { observedAt: deepest.observedAt } : {}) };
    } else {
      out.push({ label: 'DEEPEST SNOW', value: 'No snow', location: `at any of the ${snowStations.length} stations that measure it` });
    }
  }

  // Once-a-day reports (observers, the Mansfield stake, NOHRSC): their own line, so a morning report is never ranked against a live sensor.
  const observed = all.filter((s): s is ExtremeStation & { snowDepthIn: number } => (Boolean(s.observer) || headlineWindowMinutes(s.source) === 0) && !s.stale && s.snowDepthIn != null && s.snowDepthIn > 0);
  if (observed.length > 0) {
    const deepest = observed.reduce((max, curr) => (beats(curr.snowDepthIn, max.snowDepthIn, curr, max) ? curr : max), observed[0]);
    const depth = `${Math.round(deepest.snowDepthIn * 10) / 10} in`;
    out.push({ label: 'DEEPEST SNOW, DAILY REPORT', value: depth, valueMain: depth, sensorSnow, ...at(deepest) });
  }
  return out;
}

const STATIONS_REPORT_SECONDS = 300;

/**
 * The full load, cached for five minutes. It fills stations that did not report from their last good reading
 * (station-store.ts, itself read from the database at most every 6 hours) and is skipped quietly when there is no
 * database.
 */
const loadCachedMountainConditionsReport = unstable_cache(
  async () => loadMountainConditionsReport({ storedFallback: true }),
  ['mwx-stations-report-v2'],
  { revalidate: STATIONS_REPORT_SECONDS, tags: ['weather-stations'] },
);

const SAVE_WINDOW_SECONDS = 6 * 60 * 60;

/**
 * Saves fresh readings through station-store.ts, once per 6-hour window for the whole site. That layer also limits
 * each source to one shared-cache write per hour and skips row updates saved within the last hour. Saving on every
 * 5-minute refresh kept Neon awake around the clock.
 */
const saveStationsOncePerWindow = unstable_cache(
  async () => {
    const report = await loadCachedMountainConditionsReport();
    return saveStationReadings(report.stations);
  },
  ['mwx-stations-save-v1'],
  { revalidate: SAVE_WINDOW_SECONDS },
);

async function loadMountainConditionsReportMemo() {
  return rememberTtl('mwx-stations-report-v2', STATIONS_REPORT_SECONDS * 1000, async () => {
    const report = await loadCachedMountainConditionsReport();
    // Never let a failed save break the report; it is retried in the next window.
    await saveStationsOncePerWindow().catch(() => 0);
    return report;
  });
}

/** Each number's own age, for the ones an earlier report filled in (older than the row's observedAt). */
function fieldAges(s: MeasuredStation): ExtremeStation['fieldAgeMinutes'] {
  if (!s.fieldObservedAt || !s.observedAt) return undefined;
  const out: NonNullable<ExtremeStation['fieldAgeMinutes']> = {};
  for (const [key, at] of Object.entries(s.fieldObservedAt) as Array<[ScalarFieldKey, string]>) {
    const age = observationAgeMinutes(at);
    if (age !== null && Date.parse(at) !== Date.parse(s.observedAt)) out[key] = age;
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export async function loadWeatherExtremes(): Promise<ExtremeReport> {
  const report = await loadMountainConditionsReportMemo();
  const stations: ExtremeStation[] = report.stations.map((s) => ({
    source: s.source,
    sourceUrl: s.sourceUrl,
    sourceAlso: s.sourceAlso,
    stationId: s.stationId,
    name: s.name,
    tag: s.tag,
    state: s.state,
    elevationFt: s.elevationFt,
    temperature: s.temperature,
    windChill: s.windChill,
    reportedWindChill: s.reportedWindChill,
    windSpeed: s.windSpeed,
    windGust: s.windGust,
    snowDepthIn: s.snowDepthIn,
    road: s.road,
    columns: s.columns,
    observer: s.observer,
    ageMinutes: s.ageMinutes,
    observedAt: s.observedAt,
    fieldAgeMinutes: fieldAges(s),
    fieldObservedAt: s.fieldObservedAt,
    unverified: s.unverified,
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
