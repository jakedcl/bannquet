import { cachedSourceRead, buildSourceResult, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import {
  parseNohrscSnowdepthEnglishUrl,
  parseNohrscStationSnowText,
  reportTimeFromNohrscToken,
} from '@/lib/mountain-weather/parse/nohrsc-stations';
import type { NohrscStationRow } from '@/lib/mountain-weather/parse/nohrsc-stations';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';

const NOHRSC_BASE = 'https://www.nohrsc.noaa.gov';
const REPORTS_PAGE =
  'https://www.nohrsc.noaa.gov/nsa/reports.html?region=Northeast&var=snowdepth';

export const NOHRSC_STATION_SNOWDEPTH_DEF: SourceDef = {
  id: 'nohrsc-station-snowdepth-ne',
  org: 'NOHRSC',
  kind: 'measured',
  terms: 'reuse-ok',
  url: REPORTS_PAGE,
  ttlSeconds: 900,
  expectedEveryHours: 6,
  season: 'winter',
};

type ResolvedTable = {
  tableUrl: string;
  reportToken: string | null;
};

async function resolveLatestTable(): Promise<ResolvedTable | null> {
  const page = await fetchSourceBody(REPORTS_PAGE, 12_000, { accept: 'text/html' });
  if (!page.ok) return null;
  const hit = parseNohrscSnowdepthEnglishUrl(page.text);
  if (!hit) return null;
  return {
    tableUrl: `${NOHRSC_BASE}${hit.path}`,
    reportToken: hit.reportToken,
  };
}

async function load(): Promise<SourceResult<NohrscStationRow[]>> {
  const resolved = await resolveLatestTable();
  if (!resolved) {
    return {
      status: 'error',
      data: null,
      issuedAt: null,
      validFrom: null,
      validTo: null,
      sourceUrl: REPORTS_PAGE,
      error: 'Could not find the latest NOHRSC Northeast snow depth table',
    };
  }
  const fetched = await fetchSourceBody(resolved.tableUrl, 15_000, { accept: 'text/plain' });
  const issuedAt =
    reportTimeFromNohrscToken(resolved.reportToken ?? '') ??
    (fetched.ok ? fetched.issuedAt ?? fetched.fetchedAt ?? null : null);
  return buildSourceResult({
    fetched: fetched.ok ? { ...fetched, sourceUrl: resolved.tableUrl } : fetched,
    parse: parseNohrscStationSnowText,
    issuedAt,
  });
}

const readCached = cachedSourceRead({
  cacheKey: [NOHRSC_STATION_SNOWDEPTH_DEF.id, 'live-discover-v1'],
  def: NOHRSC_STATION_SNOWDEPTH_DEF,
  read: load,
});

export function readNohrscStationSnowdepth(): Promise<SourceResult<NohrscStationRow[]>> {
  return readCached();
}