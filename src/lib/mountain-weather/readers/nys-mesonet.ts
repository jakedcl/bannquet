import { buildSourceResult, cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import { parseNysmStation } from '@/lib/mountain-weather/station-fields/nysm';
import { columnsFromParsed, type ColumnValues } from '@/lib/mountain-weather/station-columns';
import type { ConditionsSource } from '@/lib/mountain-weather/conditions-stations';


/**
 * New York State Mesonet, one station at a time, from the same public CSV the
 * UAlbany Whiteface dashboard uses. The Mesonet program said it is fine to use
 * as long as Bannquet does not use it for anything that makes a profit
 * (confirmed by email, 2026-11-30). Credit the New York State Mesonet wherever
 * the readings are shown.
 */
export function nysMesonetSourceDef(siteId: string): SourceDef {
  const id = siteId.toLowerCase();
  return {
    id: `nys-mesonet-${id}`,
    org: 'New York State Mesonet',
    kind: 'measured',
    terms: 'non-commercial',
    url: `https://api.nysmesonet.org/data/dynserv/exportsite/csv/nysm/${id}/latest`,
    ttlSeconds: 300,
    expectedEveryHours: 0.5,
  };
}

/** The network as one entry for the sources list; each station is read from its own address. */
export const NYS_MESONET_DEF: SourceDef = {
  ...nysMesonetSourceDef('{site}'),
  id: 'nys-mesonet',
};

export const NYS_MESONET_PAGE = 'https://www.nysmesonet.org';

export type NysMesonetReading = {
  id: string;
  elevationFt: number | null;
  /** ISO time of the reading (the feed gives UTC). */
  observedAt: string | null;
  tempF: number | null;
  windMph: number | null;
  /** The strongest wind in the reporting interval. */
  gustMph: number | null;
  /** Snow depth on the ground in inches; null when the station sends none. */
  snowDepthIn: number | null;
  /** The other table columns, from the station-page parser. */
  columns: ColumnValues;
};

/** The table columns from the station-page parser; a parse problem leaves them blank, never breaks the reading. */
function safeColumns(source: ConditionsSource, parse: () => { fields: import('@/lib/mountain-weather/station-fields/types').StationField[] }): ColumnValues {
  try {
    return columnsFromParsed(source, parse().fields);
  } catch {
    return {};
  }
}
const round1 = (n: number) => Math.round(n * 10) / 10;

function numberOrNull(value: string | undefined): number | null {
  if (value === undefined || value.trim() === '') return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** "20261130T181000" (UTC) to an ISO string. */
function isoFromStamp(stamp: string | undefined): string | null {
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/.exec((stamp ?? '').trim());
  return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}Z` : null;
}

/** Pure parser for the Mesonet's `latest` CSV: a header row, then the newest row. */
export function parseNysMesonetCsv(text: string): NysMesonetReading {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length < 2) throw new Error('NYS Mesonet CSV had no data row');
  // Headers look like "temperature_2m [degC]"; the name before the bracket is the key.
  const keys = lines[0].split(',').map((h) => h.replace(/\s*\[.*$/, '').trim());
  const cells = lines[lines.length - 1].split(',');
  const at = (key: string) => cells[keys.indexOf(key)];
  const station = at('station');
  if (!station) throw new Error('NYS Mesonet CSV had no station column');

  const tempC = numberOrNull(at('temperature_2m'));
  const windMps = numberOrNull(at('wind_speed'));
  const gustMps = numberOrNull(at('wind_maximum'));
  const elevationM = numberOrNull(at('elevation'));
  return {
    id: station.trim(),
    elevationFt: elevationM === null ? null : Math.round(elevationM * 3.28084),
    observedAt: isoFromStamp(at('datetime')),
    tempF: tempC === null ? null : round1(tempC * 1.8 + 32),
    windMph: windMps === null ? null : round1(windMps * 2.236936),
    gustMph: gustMps === null ? null : round1(gustMps * 2.236936),
    snowDepthIn: numberOrNull(at('snow_depth')),
    columns: safeColumns('NYSM', () => parseNysmStation(text)),
  };
}

const readers = new Map<string, () => Promise<SourceResult<NysMesonetReading>>>();

/** The newest reading from one NYS Mesonet site, such as `WFMB`. */
export function readNysMesonetLatest(siteId: string): Promise<SourceResult<NysMesonetReading>> {
  let read = readers.get(siteId);
  if (!read) {
    const def = nysMesonetSourceDef(siteId);
    read = cachedSourceRead({
      cacheKey: [def.id, 'latest-v1'],
      def,
      read: async () => {
        const fetched = await fetchSourceBody(def.url, 10_000, { accept: 'text/csv, text/plain' });
        const result = buildSourceResult({ fetched, parse: parseNysMesonetCsv });
        if (result.data?.observedAt) result.issuedAt = result.data.observedAt;
        return result;
      },
    });
    readers.set(siteId, read);
  }
  return read();
}
