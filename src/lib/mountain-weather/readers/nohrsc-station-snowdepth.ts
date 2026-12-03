import { cachedSourceRead, fetchSourceBody } from '@/lib/mountain-weather/fetch-source';
import {
  nohrscSnowdepthCandidates,
  parseNohrscSnowdepthEnglishUrl,
  parseNohrscStationSnowText,
  reportTimeFromNohrscToken,
} from '@/lib/mountain-weather/parse/nohrsc-stations';
import type { NohrscStationRow } from '@/lib/mountain-weather/parse/nohrsc-stations';
import type { SourceDef, SourceResult } from '@/lib/mountain-weather/source-types';

const NOHRSC_BASE = 'https://www.nohrsc.noaa.gov';
const REPORTS_PAGE =
  'https://www.nohrsc.noaa.gov/nsa/reports.html?region=Northeast&var=snowdepth';
/** The current 6-hour slot and the three before it: a day of tables. */
const CANDIDATE_SLOTS = 4;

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

export type TableFetcher = (url: string) => ReturnType<typeof fetchSourceBody>;

function errorResult(sourceUrl: string, error: string): SourceResult<NohrscStationRow[]> {
  return { status: 'error', data: null, issuedAt: null, validFrom: null, validTo: null, sourceUrl, error };
}

function okResult(sourceUrl: string, reportToken: string, rows: NohrscStationRow[]): SourceResult<NohrscStationRow[]> {
  return {
    status: 'ok',
    data: rows,
    issuedAt: reportTimeFromNohrscToken(reportToken),
    validFrom: null,
    validTo: null,
    sourceUrl,
  };
}

/**
 * Newest Northeast snow depth table. Tries the fixed table paths for the last day of 6-hour slots, newest first,
 * stepping past missing and header-only files. Only if none of those answer does it fall back to the reports page,
 * which links the latest table but is a slow 100 KB page (its fetch timing out was the production failure).
 */
export async function loadNohrscStationSnowdepth(
  now: Date = new Date(),
  fetchText: TableFetcher = (url) => fetchSourceBody(url, 15_000, { accept: 'text/plain' }),
  fetchPage: TableFetcher = (url) => fetchSourceBody(url, 12_000, { accept: 'text/html' }),
): Promise<SourceResult<NohrscStationRow[]>> {
  let headerOnly: { url: string; token: string } | null = null;
  let lastError: string | null = null;
  for (const candidate of nohrscSnowdepthCandidates(now, CANDIDATE_SLOTS)) {
    const url = `${NOHRSC_BASE}${candidate.path}`;
    const fetched = await fetchText(url);
    if (!fetched.ok) {
      // A timeout or network failure will not get better on another file (or the reports page) from the same host.
      if (fetched.httpStatus == null) return errorResult(url, `Could not load the latest NOHRSC Northeast snow depth table (${fetched.error})`);
      lastError = fetched.error;
      continue;
    }
    const rows = parseNohrscStationSnowText(fetched.text);
    if (rows.length > 0) return okResult(url, candidate.reportToken, rows);
    headerOnly ??= { url, token: candidate.reportToken };
  }

  const page = await fetchPage(REPORTS_PAGE);
  const hit = page.ok ? parseNohrscSnowdepthEnglishUrl(page.text) : null;
  if (hit) {
    const url = `${NOHRSC_BASE}${hit.path}`;
    const fetched = await fetchText(url);
    if (fetched.ok) return okResult(url, hit.reportToken, parseNohrscStationSnowText(fetched.text));
    lastError = fetched.error;
  } else if (!page.ok) {
    lastError = page.error;
  }

  // Every recent table answered but listed no stations: the source has nothing to report, which is not an error.
  if (headerOnly) return okResult(headerOnly.url, headerOnly.token, []);
  const why = page.ok && !hit ? 'no table link on the reports page' : lastError ?? 'no answer';
  return errorResult(REPORTS_PAGE, `Could not load the latest NOHRSC Northeast snow depth table (${why})`);
}

const readCached = cachedSourceRead({
  cacheKey: [NOHRSC_STATION_SNOWDEPTH_DEF.id, 'direct-table-v2'],
  def: NOHRSC_STATION_SNOWDEPTH_DEF,
  read: () => loadNohrscStationSnowdepth(),
});

export function readNohrscStationSnowdepth(): Promise<SourceResult<NohrscStationRow[]>> {
  return readCached();
}
