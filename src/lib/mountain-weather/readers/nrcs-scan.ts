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

type AwdbRow = {
  stationTriplet?: string;
  data?: Array<{
    values?: Array<{ date?: string; value?: number | null }>;
  }>;
};

function latestSnwd(row: AwdbRow): { snowDepthIn: number | null; observedAt: string | null } {
  const values = row.data?.[0]?.values ?? [];
  for (let i = values.length - 1; i >= 0; i--) {
    const cell = values[i];
    if (cell?.value === null || cell?.value === undefined) continue;
    const observedAt = cell.date ? new Date(cell.date.replace(' ', 'T') + ':00Z').toISOString() : null;
    return { snowDepthIn: cell.value, observedAt };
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

async function load(): Promise<SourceResult<NrcsScanReading[]>> {
  const end = new Date();
  const begin = new Date(end.getTime() - 3 * 86400000);
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const triplets = SCAN_CFG.stations.map((s) => s.triplet);
  const qs = new URLSearchParams({
    stationTriplets: triplets.join(','),
    elements: 'SNWD',
    duration: 'HOURLY',
    beginDate: fmt(begin),
    endDate: fmt(end),
  });
  const url = `${NRCS_SCAN_DEF.url}?${qs}`;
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
  cacheKey: [NRCS_SCAN_DEF.id, 'snwd-v1'],
  def: NRCS_SCAN_DEF,
  read: load,
});

export function readNrcsScanSnowDepth(): Promise<SourceResult<NrcsScanReading[]>> {
  return readCached();
}