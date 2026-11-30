import { buildSourceResult, cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { parseCoopStation } from '@/lib/mountain-weather/station-fields/coop';
import { columnsFromParsed, type ColumnValues } from '@/lib/mountain-weather/station-columns';
import type { ConditionsSource } from '@/lib/mountain-weather/conditions-stations';


/**
 * National Weather Service cooperative observers: volunteers and agencies who
 * measure snow, temperature and precipitation by hand and report once a day,
 * mostly around 7 AM. Read through the Iowa Environmental Mesonet's "currents"
 * feed, one request per state, which carries every observer that reported
 * recently. An observer that has not reported lately is simply absent, and
 * shows up again when it does (some report only in winter). Public NWS data.
 */
export function coopNetworkDef(network: string): SourceDef {
  return {
    id: `coop-${network.toLowerCase()}`,
    org: 'National Weather Service cooperative observers',
    kind: 'official',
    terms: 'reuse-ok',
    url: `https://mesonet.agron.iastate.edu/api/1/currents.json?network=${network}`,
    ttlSeconds: 900,
    expectedEveryHours: 24,
  };
}

export const COOP_DEF: SourceDef = { ...coopNetworkDef('{STATE}_COOP'), id: 'coop-observers' };

export function coopPageUrl(network: string, station: string): string {
  return `https://mesonet.agron.iastate.edu/sites/site.php?station=${encodeURIComponent(station)}&network=${network}`;
}

/** One observer's newest report. */
export type CoopReport = {
  station: string;
  /** ISO time of the report. */
  observedAt: string | null;
  /** Snow that fell in the last day, inches. */
  snowfallIn: number | null;
  /** Snow on the ground, inches. */
  snowDepthIn: number | null;
  /** Water in the snow on the ground, inches. */
  snowWaterIn: number | null;
  maxTempF: number | null;
  minTempF: number | null;
  /** The other table columns, from the station-page parser. */
  columns: ColumnValues;
  /** The raw row, kept for the station page. */
  row: Record<string, unknown>;
};

/** The table columns from the station-page parser; a parse problem leaves them blank, never breaks the reading. */
function safeColumns(source: ConditionsSource, parse: () => { fields: import('@/lib/mountain-weather/station-fields/types').StationField[] }): ColumnValues {
  try {
    return columnsFromParsed(source, parse().fields);
  } catch {
    return {};
  }
}
const num = (v: unknown): number | null => {
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  }
  return null;
};

/** Pure parser: IEM's pandas-style `{schema, data: [rows]}`. */
export function parseCoopCurrents(jsonText: string): CoopReport[] {
  const doc = JSON.parse(jsonText) as { data?: Array<Record<string, unknown>> };
  if (!Array.isArray(doc.data)) throw new Error('IEM observer response had no data list');
  return doc.data
    .filter((row) => typeof row.station === 'string')
    .map((row) => ({
      station: String(row.station),
      observedAt: typeof row.utc_valid === 'string' && !Number.isNaN(Date.parse(row.utc_valid)) ? new Date(row.utc_valid).toISOString() : null,
      snowfallIn: num(row.snow),
      snowDepthIn: num(row.snowd),
      snowWaterIn: num(row.snoww),
      maxTempF: num(row.max_tmpf),
      minTempF: num(row.min_tmpf),
      columns: safeColumns('OBSERVER', () => parseCoopStation(JSON.stringify(row))),
      row,
    }));
}

const readers = new Map<string, () => Promise<SourceResult<CoopReport[]>>>();

/** Every observer in one state's network that reported recently. */
export function readCoopNetwork(network: string): Promise<SourceResult<CoopReport[]>> {
  let read = readers.get(network);
  if (!read) {
    const def = coopNetworkDef(network);
    read = cachedSourceRead({
      cacheKey: [def.id, 'currents-v1'],
      def,
      read: async () => buildSourceResult({ fetched: await fetchSourceBody(def.url, 15_000, { accept: 'application/json' }), parse: parseCoopCurrents }),
    });
    readers.set(network, read);
  }
  return read();
}
