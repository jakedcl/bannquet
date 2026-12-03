import { cachedSourceRead, buildSourceResult, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';
import scanJson from '../../../../config/mountain-weather/snow-scan-stations.json';

export type NrcsScanStationConfig = {
  sitenum: number;
  triplet: string;
  name: string;
  elevationFt: number;
  lat: number;
  lon: number;
  siteUrl: string;
  nohrscDupes: string[];
};

export type NrcsScanReading = {
  config: NrcsScanStationConfig;
  snowDepthIn: number | null;
  observedAt: string | null;
};

const SCAN_CFG = scanJson as { stations: NrcsScanStationConfig[] };

export const NRCS_SCAN_DEF: SourceDef = {
  id: 'nrcs-scan-snwd',
  org: 'USDA NRCS SCAN',
  kind: 'measured',
  terms: 'reuse-ok',
  url: 'https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data',
  ttlSeconds: 1800,
  expectedEveryHours: 1,
  season: 'winter',
};

export type AwdbRow = {
  stationTriplet?: string;
  data?: Array<{
    values?: Array<{ date?: string; value?: number | null }>;
  }>;
};

/**
 * AWDB hourly timestamps ("2026-12-03 13:00") are in the station's own data time zone, a fixed offset all year with no
 * daylight saving: the station record (`/stations?stationTriplets=...`) gives `dataTimeZone` -5.0 for both Vermont SCAN
 * stations (checked 2026-12-03; the newest value that afternoon was one hour behind the clock in EST, not six).
 */
export const SCAN_DATA_UTC_OFFSET = '-05:00';

/** An AWDB local timestamp as a UTC instant (ISO), or null when it cannot be read. */
export function scanTimeToIso(date: string | undefined): string | null {
  if (!date || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(date.trim())) return null;
  const t = Date.parse(`${date.trim().replace(' ', 'T')}:00${SCAN_DATA_UTC_OFFSET}`);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

export function latestSnwd(row: AwdbRow): { snowDepthIn: number | null; observedAt: string | null } {
  const values = row.data?.[0]?.values ?? [];
  for (let i = values.length - 1; i >= 0; i--) {
    const cell = values[i];
    if (cell?.value === null || cell?.value === undefined) continue;
    return { snowDepthIn: cell.value, observedAt: scanTimeToIso(cell.date) };
  }
  return { snowDepthIn: null, observedAt: null };
}

function parseAwdbScan(text: string): Map<string, { snowDepthIn: number | null; observedAt: string | null }> {
  const doc = JSON.parse(text) as AwdbRow[];
  const out = new Map<string, { snowDepthIn: number | null; observedAt: string | null }>();
  for (const row of doc) {
    if (!row.stationTriplet) continue;
    out.set(row.stationTriplet, latestSnwd(row));
  }
  return out;
}

export function nrcsScanStations(): NrcsScanStationConfig[] {
  return SCAN_CFG.stations;
}

export function nohrscIdsReplacedByScan(): Set<string> {
  return new Set(SCAN_CFG.stations.flatMap((s) => s.nohrscDupes));
}

/** The AWDB request for the SCAN depth readings up to now (see the endDate note below). */
export function scanQueryUrl(now = new Date()): string {
  const begin = new Date(now.getTime() - 3 * 86400000);
  // A bare endDate stops at 00:00 of that day (local midnight), which cut off the whole current day and left the newest
  // reading about 13 h old. Asking through tomorrow's date returns everything up to now.
  const through = new Date(now.getTime() + 86400000);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const triplets = SCAN_CFG.stations.map((s) => s.triplet);
  const qs = new URLSearchParams({
    stationTriplets: triplets.join(','),
    elements: 'SNWD',
    duration: 'HOURLY',
    beginDate: fmt(begin),
    endDate: fmt(through),
  });
  return `${NRCS_SCAN_DEF.url}?${qs}`;
}

async function load(): Promise<SourceResult<NrcsScanReading[]>> {
  const url = scanQueryUrl();
  const fetched = await fetchSourceBody(url, 15_000, { accept: 'application/json' });
  return buildSourceResult({
    fetched: fetched.ok ? { ...fetched, sourceUrl: url } : fetched,
    parse: (text) => {
      const byTriplet = parseAwdbScan(text);
      return SCAN_CFG.stations.map((config) => {
        const hit = byTriplet.get(config.triplet) ?? { snowDepthIn: null, observedAt: null };
        return { config, ...hit };
      });
    },
    issuedAt: fetched.ok ? fetched.fetchedAt ?? null : null,
  });
}

const readCached = cachedSourceRead({
  cacheKey: [NRCS_SCAN_DEF.id, 'snwd-v2'],
  def: NRCS_SCAN_DEF,
  read: load,
});

export function readNrcsScanSnowDepth(): Promise<SourceResult<NrcsScanReading[]>> {
  return readCached();
}