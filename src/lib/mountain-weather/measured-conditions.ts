import { readNwsStationLatest } from '@/lib/mountain-weather/readers/nws-station';
import { readMesonetLatest } from '@/lib/mountain-weather/readers/mesonet-mwo';
import { readNysMesonetLatest } from '@/lib/mountain-weather/readers/nys-mesonet';
import { feelsLikeF } from '@/lib/feels-like';
import { conditionsStations, mesonetStationConfigs, nysMesonetStationConfigs, type ConditionsStation, type StationTag } from '@/lib/mountain-weather/conditions-stations';
import {
  observationAgeMinutes,
  stationHasPlaceholderName,
  stationMeasuredScalars,
  stationObservationStale,
} from '@/lib/mountain-weather/station-scalars';

const POOL = 4;

/** A reading older than this is dropped as "not reporting". Between the stale cutoff and this it is shown greyed out. */
const DROP_AFTER_MINUTES = 24 * 60;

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
  stationId: string;
  name: string;
  tag: StationTag;
  state: string;
  elevationFt: number | null;
  observedAt: string | null;
  ageMinutes: number | null;
  /** True when the newest report is old enough that it is not "right now". Shown greyed out and left out of the headline numbers. */
  stale: boolean;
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

export async function loadMountainConditionsReport(): Promise<MountainConditionsReport> {
  const wanted = conditionsStations();
  const nysConfigs = nysMesonetStationConfigs();
  const [readings, mesonet, nysReadings] = await Promise.all([
    mapPool(wanted, POOL, async (station) => [station, await readNwsStationLatest(station.stationId)] as const),
    readMesonetLatest(),
    Promise.all(nysConfigs.map(async (config) => [config, await readNysMesonetLatest(config.stationId)] as const)),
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
      windChill: temp === null ? null : (scalars.windChillF ?? temp),
      windSpeed: scalars.windMph,
      windGust: scalars.gustMph,
    });
  }

  // Mount Washington Observatory's mesonet: one request covers every station.
  const mesonetConfigs = mesonetStationConfigs();
  const mesonetAnswered = mesonet.status !== 'error' && mesonet.data !== null;
  if (!mesonetAnswered) {
    unavailable.push('Mount Washington Observatory mesonet');
  } else {
    const live = new Map((mesonet.data ?? []).map((s) => [s.id, s]));
    for (const config of mesonetConfigs) {
      const reading = live.get(config.stationId);
      const skip = (why: string) => {
        missing.push(config.name);
        failures.push(`${config.name}: ${why}`);
      };
      if (!reading) {
        skip('not in the mesonet feed');
        continue;
      }
      const mesonetAge = observationAgeMinutes(reading.observedAt);
      const mesonetStale = stationObservationStale(reading.observedAt, 0.5);
      if (mesonetStale && (mesonetAge === null || mesonetAge > DROP_AFTER_MINUTES)) {
        skip('no report in the last day');
        continue;
      }
      if (reading.tempF === null && reading.windMph === null && reading.gustMph === null) {
        skip('no temperature or wind');
        continue;
      }
      const temp = reading.tempF === null ? null : Math.round(reading.tempF);
      stations.push({
        source: 'MWO',
        stationId: config.stationId,
        name: config.name,
        tag: config.tag,
        state: 'NH',
        elevationFt: reading.elevationFt,
        observedAt: reading.observedAt,
        ageMinutes: mesonetAge,
        stale: mesonetStale,
        temperature: temp,
        // The standard wind chill formula, from the station's own temperature and sustained wind.
        windChill:
          temp === null ? null : reading.windMph === null ? temp : Math.round(feelsLikeF({ tempF: temp, windMph: reading.windMph })),
        windSpeed: reading.windMph === null ? null : Math.round(reading.windMph),
        windGust: reading.gustMph === null ? null : Math.round(reading.gustMph),
      });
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
    const reading = result.data;
    const nysAge = observationAgeMinutes(reading.observedAt);
    const nysStale = stationObservationStale(reading.observedAt, 0.5);
    if (nysStale && (nysAge === null || nysAge > DROP_AFTER_MINUTES)) {
      missing.push(config.name);
      failures.push(`${config.name}: no report in the last day`);
      continue;
    }
    if (reading.tempF === null && reading.windMph === null && reading.gustMph === null) {
      missing.push(config.name);
      failures.push(`${config.name}: no temperature or wind`);
      continue;
    }
    const temp = reading.tempF === null ? null : Math.round(reading.tempF);
    stations.push({
      source: 'NYSM',
      stationId: config.stationId,
      name: config.name,
      tag: config.tag,
      state: 'NY',
      elevationFt: reading.elevationFt,
      observedAt: reading.observedAt,
      ageMinutes: nysAge,
      stale: nysStale,
      temperature: temp,
      windChill:
        temp === null ? null : reading.windMph === null ? temp : Math.round(feelsLikeF({ tempF: temp, windMph: reading.windMph })),
      windSpeed: reading.windMph === null ? null : Math.round(reading.windMph),
      windGust: reading.gustMph === null ? null : Math.round(reading.gustMph),
    });
  }
  const attempted = wanted.length + (mesonetAnswered ? mesonetConfigs.length : 0) + nysAnswered;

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
