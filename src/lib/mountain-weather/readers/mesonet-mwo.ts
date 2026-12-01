import { buildSourceResult, cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { parseMwoStation } from '@/lib/mountain-weather/station-fields/mwo';
import { columnsFromParsed, type ColumnValues } from '@/lib/mountain-weather/station-columns';
import type { StationSource } from '@/lib/mountain-weather/stations';


/**
 * Mount Washington Observatory's Regional Mesonet: about 30 weather stations on
 * and around the White Mountains, from the Observatory tower to ski areas.
 * Open JSON, no key. The Observatory said it is fine to use as long as the
 * site does not make money (confirmed 2026-11-30; not published in writing).
 * Always credit Mount Washington Observatory where the readings are shown.
 */
export const MWO_MESONET_DEF: SourceDef = {
  id: 'mwo-mesonet',
  org: 'Mount Washington Observatory',
  kind: 'measured',
  terms: 'non-commercial',
  url: 'https://xmountwashington.appspot.com/api/v2/stations/latest',
  ttlSeconds: 300,
  expectedEveryHours: 0.5,
};

export const MWO_MESONET_PAGE = 'https://nhmesonet.org';

/** One station's newest reading, in the units Bannquet shows. */
export type MesonetStation = {
  id: string;
  name: string;
  lat: number | null;
  lon: number | null;
  elevationFt: number | null;
  /** ISO time of the reading. */
  observedAt: string | null;
  tempF: number | null;
  /** Sustained wind. */
  windMph: number | null;
  /** Peak gust over the reporting interval. */
  gustMph: number | null;
  /** Snow depth on the ground, in inches, from the station's snow sensor. Null when it has none. */
  snowDepthIn: number | null;
  /** New snow over the mesonet's reporting day, inches. */
  snowfallDayIn: number | null;
  /** Season snowfall total at the sensor, inches. */
  snowfallSeasonIn: number | null;
  /** The other table columns (humidity, pressure, soil and so on), from the station-page parser. */
  columns: ColumnValues;
};

type RawSensor = { value?: unknown; qa_flag?: unknown };
type RawMeasurement = { measurement_key?: string; unitSymbol?: string; sensors?: RawSensor[] };
type RawStation = {
  stationId?: string;
  metadata?: {
    stationLongName?: string;
    stationDecommissionDate?: string | null;
    latitude?: number;
    longitude?: number;
    elevationMasl?: number;
  };
  latest?: { date?: string; measurements?: RawMeasurement[] } | null;
};

/** The table columns from the station-page parser; a parse problem leaves them blank, never breaks the reading. */
function safeColumns(source: StationSource, parse: () => { fields: import('@/lib/mountain-weather/station-fields/types').StationField[] }): ColumnValues {
  try {
    return columnsFromParsed(source, parse().fields);
  } catch {
    return {};
  }
}
const round1 = (n: number) => Math.round(n * 10) / 10;

/** The first sensor that passed quality control. A station's sensors can disagree; the first is its primary one. */
function firstGoodValue(measurements: RawMeasurement[], key: string): { value: number; unit: string } | null {
  const measurement = measurements.find((m) => m.measurement_key === key);
  if (!measurement) return null;
  for (const sensor of measurement.sensors ?? []) {
    if (sensor.qa_flag === 0 && typeof sensor.value === 'number' && Number.isFinite(sensor.value)) {
      return { value: sensor.value, unit: measurement.unitSymbol ?? '' };
    }
  }
  return null;
}

function toMph(reading: { value: number; unit: string } | null): number | null {
  if (!reading) return null;
  if (reading.unit === 'mps') return round1(reading.value * 2.236936);
  if (reading.unit === 'kt') return round1(reading.value * 1.150779);
  return null;
}

/** Snow depth arrives in millimetres. */
function toInches(reading: { value: number; unit: string } | null): number | null {
  if (!reading || reading.unit !== 'mm') return null;
  return Math.max(0, round1(reading.value / 25.4));
}

function toF(reading: { value: number; unit: string } | null): number | null {
  if (!reading || reading.unit !== 'degC') return null;
  return round1(reading.value * 1.8 + 32);
}

/** Pure parser for `/stations/latest`: skips decommissioned stations and sensors that failed quality control. */
export function parseMesonetLatest(jsonText: string): MesonetStation[] {
  const doc = JSON.parse(jsonText) as unknown;
  if (!Array.isArray(doc)) throw new Error('Mesonet response was not a list of stations');
  const out: MesonetStation[] = [];
  for (const raw of doc as RawStation[]) {
    const meta = raw.metadata;
    if (!raw.stationId || !meta || meta.stationDecommissionDate) continue;
    const measurements = raw.latest?.measurements ?? [];
    out.push({
      id: raw.stationId,
      name: meta.stationLongName ?? raw.stationId,
      lat: typeof meta.latitude === 'number' ? meta.latitude : null,
      lon: typeof meta.longitude === 'number' ? meta.longitude : null,
      elevationFt: typeof meta.elevationMasl === 'number' ? Math.round(meta.elevationMasl * 3.28084) : null,
      observedAt: raw.latest?.date ?? null,
      tempF: toF(firstGoodValue(measurements, 'air_temperature')),
      windMph: toMph(firstGoodValue(measurements, 'wind_speed')),
      gustMph: toMph(firstGoodValue(measurements, 'wind_speed_peak')),
      snowDepthIn: toInches(firstGoodValue(measurements, 'snow_depth')),
      snowfallDayIn: toInches(firstGoodValue(measurements, 'daily_snowfall')),
      snowfallSeasonIn: toInches(firstGoodValue(measurements, 'snowfall_accumulated')),
      columns: safeColumns('MWO', () => parseMwoStation(JSON.stringify(raw))),
    });
  }
  return out;
}

async function load(): Promise<SourceResult<MesonetStation[]>> {
  const fetched = await fetchSourceBody(MWO_MESONET_DEF.url, 10_000, { accept: 'application/json' });
  const result = buildSourceResult({ fetched, parse: parseMesonetLatest });
  if (result.data) {
    const newest = result.data.map((s) => s.observedAt).filter((t): t is string => Boolean(t)).sort().pop();
    if (newest) result.issuedAt = newest;
  }
  return result;
}

const cachedRead = cachedSourceRead({ cacheKey: [MWO_MESONET_DEF.id, 'latest-v1'], def: MWO_MESONET_DEF, read: load });

/** Every active Mesonet station's newest reading, in one request. */
export function readMesonetLatest(): Promise<SourceResult<MesonetStation[]>> {
  return cachedRead();
}
