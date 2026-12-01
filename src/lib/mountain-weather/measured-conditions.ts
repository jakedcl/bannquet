import { readNwsStationLatest } from '@/lib/mountain-weather/readers/nws-station';
import { readMesonetLatest } from '@/lib/mountain-weather/readers/mesonet-mwo';
import { readNysMesonetLatest } from '@/lib/mountain-weather/readers/nys-mesonet';
import { ASRC_WHITEFACE_PAGE, readAsrcWhitefaceSummit } from '@/lib/mountain-weather/readers/asrc-whiteface-summit';
import { readWeatherLinkLatest, weatherLinkPageUrl } from '@/lib/mountain-weather/readers/weatherlink-embed';
import { ambientPageUrl, readAmbientPublicLatest } from '@/lib/mountain-weather/readers/ambient-public';
import { columnsFromNws, type ColumnValues } from '@/lib/mountain-weather/station-columns';
import { coopPageUrl, readCoopNetwork } from '@/lib/mountain-weather/readers/coop-observers';
import { KILLINGTON_PAGE, readKillington } from '@/lib/mountain-weather/readers/killington-report';
import { ambientStationConfigs, asrcStationConfigs, observerStationConfigs, cameraStationConfigs, conditionsStations, killingtonStationConfigs, mesonetStationConfigs, nysMesonetStationConfigs, weatherLinkStationConfigs, type ConditionsStation, type StationTag } from '@/lib/mountain-weather/conditions-stations';
import {
  observationAgeMinutes,
  stationHasPlaceholderName,
  stationMeasuredScalars,
  stationObservationStale,
} from '@/lib/mountain-weather/station-scalars';

const POOL = 4;

/** A reading older than this is dropped as "not reporting". Between the stale cutoff and this it is shown greyed out. */
const DROP_AFTER_MINUTES = 24 * 60;

/** Observers report once a day, so their report is only "old" after a day and a half. */
const OBSERVER_STALE_AFTER_MINUTES = 36 * 60;

async function mapPool<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next;
      next += 1;
      results[index] = await fn(items[index]);
    }
  }
  const workers = Math.min(limit, items.length);
  if (workers === 0) return results;
  await Promise.all(Array.from({ length: workers }, () => worker()));
  return results;
}

/** One live reading from one weather station, named for where the station is. */
export type MeasuredStation = {
  source: ConditionsStation['source'];
  /** A page where this station's reading can be checked, when the source has one. */
  sourceUrl?: string;
  stationId: string;
  name: string;
  tag: StationTag;
  state: string;
  elevationFt: number | null;
  observedAt: string | null;
  ageMinutes: number | null;
  /** The other table columns (humidity, pressure, soil and so on). Missing means the station did not send it. */
  columns?: ColumnValues;
  /** A once-a-day report from a volunteer observer. Not live; kept out of the headline numbers. */
  observer?: boolean;
  /** The source gives no time for the reading, so its age is unknown. Shown without an age; never in the headline numbers. */
  undated?: boolean;
  /** True when the newest report is old enough that it is not "right now". Shown greyed out and left out of the headline numbers. */
  stale: boolean;
  /** Snow depth on the ground in inches, from a snow sensor. Null when the station has none. */
  snowDepthIn?: number | null;
  /** Null when the station sends no temperature. */
  temperature: number | null;
  windChill: number | null;
  /** Null when the station sends a gust but no sustained wind. */
  windSpeed: number | null;
  windGust: number | null;
};

export type MountainConditionsReport = {
  success: boolean;
  stations: MeasuredStation[];
  /** Names of stations that did not report, so the page can say which. */
  missing: string[];
  /** Whole sources that did not answer, such as the Mount Washington Observatory mesonet. */
  unavailable: string[];
  error?: string;
  attempted: number;
  succeeded: number;
  failed: number;
};

/**
 * Reads every station (the Stations table and Extremes), or only the ids in `only` (a place's Live tab). Both go
 * through this one function, so a station reads the same everywhere. A source with no wanted station is not fetched.
 */
export async function loadMountainConditionsReport(options: { only?: ReadonlySet<string> } = {}): Promise<MountainConditionsReport> {
  const only = options.only;
  const keep = <T extends { stationId: string }>(configs: T[]): T[] => (only ? configs.filter((c) => only.has(c.stationId)) : configs);
  const wanted = keep(conditionsStations());
  const nysConfigs = keep(nysMesonetStationConfigs());
  const asrcConfigs = keep(asrcStationConfigs());
  const weatherLinkConfigs = keep(weatherLinkStationConfigs());
  const killingtonConfigs = keep(killingtonStationConfigs());
  const ambientConfigs = keep(ambientStationConfigs());
  const mesonetConfigs = keep(mesonetStationConfigs());
  const cameraConfigs = keep(cameraStationConfigs());
  const observerConfigs = keep(observerStationConfigs());
  const [readings, mesonet, nysReadings, asrcReadings, weatherLinkReadings, ambientReadings] = await Promise.all([
    mapPool(wanted, POOL, async (station) => [station, await readNwsStationLatest(station.stationId)] as const),
    mesonetConfigs.length > 0 ? readMesonetLatest() : Promise.resolve(null),
    mapPool(nysConfigs, 6, async (config) => [config, await readNysMesonetLatest(config.stationId)] as const),
    Promise.all(asrcConfigs.map(async (config) => [config, await readAsrcWhitefaceSummit()] as const)),
    Promise.all(weatherLinkConfigs.map(async (config) => [config, await readWeatherLinkLatest(config.shareId)] as const)),
    Promise.all(ambientConfigs.map(async (config) => [config, await readAmbientPublicLatest(config.slug)] as const)),
  ]);

  const unavailable: string[] = [];
  const missing: string[] = [];
  const failures: string[] = [];
  const stations: MeasuredStation[] = [];

  for (const [station, result] of readings) {
    const skip = (why: string) => {
      missing.push(station.name);
      failures.push(`${station.name}: ${why}`);
    };
    if (result.status !== 'ok' || !result.data) {
      skip(result.error ?? 'no station data');
      continue;
    }
    if (stationHasPlaceholderName(result.data)) {
      skip('placeholder station');
      continue;
    }
    const scalars = stationMeasuredScalars(result.data);
    const stale = stationObservationStale(scalars.observedAt);
    if (stale && (scalars.ageMinutes === null || scalars.ageMinutes > DROP_AFTER_MINUTES)) {
      skip('no report in the last day');
      continue;
    }
    // A station with wind but no temperature still shows its wind; the temperature cells stay blank.
    if (scalars.tempF === null && scalars.windMph === null && scalars.gustMph === null) {
      skip('no temperature or wind');
      continue;
    }
    const temp = scalars.tempF;
    stations.push({
      source: 'NWS',
      stationId: station.stationId,
      name: station.name,
      tag: station.tag,
      state: station.state,
      elevationFt: station.elevationFt,
      observedAt: scalars.observedAt,
      ageMinutes: scalars.ageMinutes,
      stale,
      temperature: temp,
      windChill: scalars.windChillF,
      windSpeed: scalars.windMph,
      windGust: scalars.gustMph,
      columns: columnsFromNws(result.data.fields),
    });
  }

  /** Adds one reading from a non-NWS source. Old readings stay (greyed out) for a day, then drop to "not reporting". */
  type OtherReading = {
    tempF: number | null;
    windMph: number | null;
    gustMph: number | null;
    /** Snow depth in inches, from a snow sensor, when the station has one. */
    snowDepthIn?: number | null;
    columns?: ColumnValues;
    /** The station's own feels-like, when it sends one. */
    feelsLikeF?: number | null;
    elevationFt: number | null;
    observedAt: string | null;
  };
  const addReading = (
    source: MeasuredStation['source'],
    config: { stationId: string; name: string; tag: StationTag; state: string; sourceUrl?: string },
    reading: OtherReading,
    staleAfterHours: number,
    options: { undated?: boolean } = {},
  ) => {
    const skip = (why: string) => {
      missing.push(config.name);
      failures.push(`${config.name}: ${why}`);
    };
    const age = options.undated ? null : observationAgeMinutes(reading.observedAt);
    const stale = options.undated ? false : stationObservationStale(reading.observedAt, staleAfterHours);
    if (age === null && !options.undated) return skip('no readable time stamp');
    if (stale && age !== null && age > DROP_AFTER_MINUTES) return skip('no report in the last day');
    if (reading.tempF === null && reading.windMph === null && reading.gustMph === null) return skip('no temperature or wind');
    const temp = reading.tempF === null ? null : Math.round(reading.tempF);
    // Only a feels-like the station itself reports. We never work one out.
    const chill = reading.feelsLikeF != null ? Math.round(reading.feelsLikeF) : null;
    stations.push({
      source,
      sourceUrl: config.sourceUrl,
      stationId: config.stationId,
      name: config.name,
      tag: config.tag,
      state: config.state,
      elevationFt: reading.elevationFt,
      observedAt: reading.observedAt,
      ageMinutes: age,
      undated: options.undated,
      stale,
      temperature: temp,
      windChill: chill,
      windSpeed: reading.windMph === null ? null : Math.round(reading.windMph),
      windGust: reading.gustMph === null ? null : Math.round(reading.gustMph),
      snowDepthIn: reading.snowDepthIn ?? null,
      columns: reading.columns,
    });
  };

  // Mount Washington Observatory's mesonet: one request covers every station.
  const mesonetAnswered = mesonet !== null && mesonet.status !== 'error' && mesonet.data !== null;
  if (mesonet !== null && !mesonetAnswered) {
    unavailable.push('Mount Washington Observatory mesonet');
  } else if (mesonet !== null) {
    const live = new Map((mesonet?.data ?? []).map((s) => [s.id, s]));
    for (const config of mesonetConfigs) {
      const reading = live.get(config.stationId);
      if (!reading) {
        missing.push(config.name);
        failures.push(`${config.name}: not in the mesonet feed`);
        continue;
      }
      addReading('MWO', { ...config, state: 'NH' }, reading, 0.5);
    }
  }

  // New York State Mesonet: one small request per station.
  let nysAnswered = 0;
  for (const [config, result] of nysReadings) {
    if (result.status === 'error' || !result.data) {
      if (!unavailable.includes('New York State Mesonet')) unavailable.push('New York State Mesonet');
      continue;
    }
    nysAnswered += 1;
    addReading('NYSM', { ...config, state: 'NY' }, result.data, 0.5);
  }

  // Whiteface summit (UAlbany ASRC) and Saddleback (public WeatherLink pages): single stations that can simply be quiet.
  for (const [config, result] of asrcReadings) {
    if (result.status === 'error' || !result.data) {
      missing.push(config.name);
      failures.push(`${config.name}: ${result.error ?? 'no data'}`);
      continue;
    }
    addReading('ASRC', { ...config, sourceUrl: ASRC_WHITEFACE_PAGE }, { ...result.data, gustMph: null, elevationFt: config.elevationFt }, 0.5);
  }
  for (const [config, result] of weatherLinkReadings) {
    if (result.status === 'error' || !result.data) {
      missing.push(config.name);
      failures.push(`${config.name}: ${result.error ?? 'no data'}`);
      continue;
    }
    addReading('WEATHERLINK', { ...config, sourceUrl: weatherLinkPageUrl(config.shareId) }, { ...result.data, gustMph: null, elevationFt: null }, 0.5);
  }

  // Mad River Glen's three Ambient Weather stations.
  for (const [config, result] of ambientReadings) {
    if (result.status === 'error' || !result.data) {
      missing.push(config.name);
      failures.push(`${config.name}: ${result.error ?? 'no data'}`);
      continue;
    }
    addReading('AMBIENT', { ...config, sourceUrl: ambientPageUrl(config.slug) }, { ...result.data, elevationFt: null }, 0.5);
  }

  // Killington: temperature only, with no time stamp.
  const killington = killingtonConfigs.length > 0 ? await readKillington() : null;
  for (const config of killingtonConfigs) {
    const sensor = killington?.data?.sensors.find((s) => s.name === config.resortName);
    if (!sensor) {
      missing.push(config.name);
      failures.push(`${config.name}: ${killington?.error ?? 'not on the resort page'}`);
      continue;
    }
    addReading(
      'RESORT',
      { ...config, sourceUrl: KILLINGTON_PAGE },
      { tempF: sensor.tempF, windMph: null, gustMph: null, elevationFt: config.elevationFt, observedAt: null },
      0.5,
      { undated: true },
    );
  }

  // Cameras that show a snow stake: no readings, but they get a row and a page.
  for (const config of cameraConfigs) {
    stations.push({
      source: 'RESORT',
      sourceUrl: config.url,
      stationId: config.stationId,
      name: config.name,
      tag: 'Camera',
      state: config.state,
      elevationFt: config.elevationFt,
      observedAt: null,
      ageMinutes: null,
      undated: true,
      stale: false,
      temperature: null,
      windChill: null,
      windSpeed: null,
      windGust: null,
    });
  }

  // Cooperative observers: once a day, listed whether or not they have reported lately. An observer with no recent report
  // keeps its row (blank) and fills in when it reports; it is not counted as missing.
  const observerNetworks = [...new Set(observerConfigs.map((c) => c.network))];
  const observerFeeds = new Map(await Promise.all(observerNetworks.map(async (network) => [network, await readCoopNetwork(network)] as const)));
  for (const config of observerConfigs) {
    const report = observerFeeds.get(config.network)?.data?.find((r) => r.station === config.coopId);
    const age = report ? observationAgeMinutes(report.observedAt) : null;
    stations.push({
      source: 'OBSERVER',
      sourceUrl: coopPageUrl(config.network, config.coopId),
      stationId: config.stationId,
      name: config.name,
      tag: config.tag,
      state: config.state,
      elevationFt: config.elevationFt,
      observedAt: report?.observedAt ?? null,
      ageMinutes: age,
      observer: true,
      undated: age === null,
      // A report is old after a day and a half, since observers report once a day.
      stale: age !== null && age > OBSERVER_STALE_AFTER_MINUTES,
      temperature: null,
      windChill: null,
      windSpeed: null,
      windGust: null,
      snowDepthIn: report?.snowDepthIn ?? null,
      columns: report?.columns,
    });
  }

  const attempted =
    wanted.length +
    (mesonetAnswered ? mesonetConfigs.length : 0) +
    nysAnswered +
    asrcReadings.length +
    weatherLinkReadings.length +
    ambientReadings.length +
    killingtonConfigs.length +
    cameraConfigs.length +
    observerConfigs.length;

  if (stations.length === 0) {
    return {
      success: false,
      stations: [],
      missing,
      unavailable,
      error: failures[0] ?? 'No measured station results',
      attempted,
      succeeded: 0,
      failed: failures.length,
    };
  }

  return {
    success: true,
    stations,
    missing,
    unavailable,
    attempted,
    succeeded: stations.length,
    failed: failures.length,
  };
}
