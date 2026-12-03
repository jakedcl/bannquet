import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {
  nohrscSnowdepthCandidates,
  parseNohrscSnowdepthEnglishUrl,
  parseNohrscStationSnowText,
} from '@/lib/mountain-weather/parse/nohrsc-stations';
import { loadNohrscStationSnowdepth, type TableFetcher } from '@/lib/mountain-weather/readers/nohrsc-station-snowdepth';

const FIX = path.resolve(process.cwd(), 'src/lib/mountain-weather/fixtures');
// Saved 2026-12-03 from www.nohrsc.noaa.gov, trimmed to the first rows (the table had 354).
const TABLE = readFileSync(path.join(FIX, 'nohrsc-snowdepth-2026120318-e.txt'), 'utf8');
// NOHRSC writes these ahead of time for slots that have not run yet.
const HEADER_ONLY = readFileSync(path.join(FIX, 'nohrsc-snowdepth-header-only.txt'), 'utf8');
// The links row of the reports page, saved the same day.
const REPORTS_LINKS = readFileSync(path.join(FIX, 'nohrsc-reports-links-2026-12-03.html'), 'utf8');

const BASE = 'https://www.nohrsc.noaa.gov';
const TABLE_18Z = `${BASE}/nsa/discussions_text/Northeast/snowdepth/202612/snowdepth_2026120318_e.txt`;
const TABLE_12Z = `${BASE}/nsa/discussions_text/Northeast/snowdepth/202612/snowdepth_2026120312_e.txt`;

type Fetched = Awaited<ReturnType<TableFetcher>>;
const ok = (url: string, text: string): Fetched => ({ ok: true, text, issuedAt: null, sourceUrl: url, httpStatus: 200 });
const notFound = (url: string): Fetched => ({ ok: false, error: 'HTTP 404', httpStatus: 404, sourceUrl: url });

function fakeFetch(files: Record<string, string>, calls: string[]) {
  return async (url: string): Promise<Fetched> => {
    calls.push(url);
    return url in files ? ok(url, files[url]!) : notFound(url);
  };
}

test('current NOHRSC table still parses: stations, depth, report hour, CoCoRaHS ids', () => {
  const rows = parseNohrscStationSnowText(TABLE);
  assert.equal(rows.length, 10);
  const kmwn = rows.find((r) => r.stationId === 'KMWN');
  assert.equal(kmwn?.amountIn, 4);
  assert.equal(kmwn?.elevationFt, 5627);
  assert.equal(kmwn?.reportTimeUtc, '2026-12-03T12:00:00.000Z');
  assert.equal(rows.find((r) => r.stationId === 'MMNV1')?.amountIn, 8);
  assert.equal(rows.find((r) => r.stationId === 'NY-HM-8')?.source, 'COCORAHS');
  assert.deepEqual(parseNohrscStationSnowText(HEADER_ONLY), []);
});

test('current NOHRSC reports page still links the English table', () => {
  const hit = parseNohrscSnowdepthEnglishUrl(REPORTS_LINKS);
  assert.equal(hit?.reportToken, '2026120318');
  assert.equal(`${BASE}${hit?.path}`, TABLE_18Z);
});

test('table paths are named from the clock, newest 6-hour slot first, across a month boundary', () => {
  const tokens = nohrscSnowdepthCandidates(new Date('2026-12-01T05:59:00Z'), 3).map((c) => c.reportToken);
  assert.deepEqual(tokens, ['2026120100', '2026113018', '2026113012']);
  const [first] = nohrscSnowdepthCandidates(new Date('2026-12-03T18:39:00Z'), 1);
  assert.equal(`${BASE}${first!.path}`, TABLE_18Z);
});

test('reads the newest table directly, without the reports page', async () => {
  const calls: string[] = [];
  const fetcher = fakeFetch({ [TABLE_18Z]: TABLE }, calls);
  const result = await loadNohrscStationSnowdepth(new Date('2026-12-03T18:39:00Z'), fetcher, fetcher);
  assert.equal(result.status, 'ok');
  assert.equal(result.data?.length, 10);
  assert.equal(result.issuedAt, '2026-12-03T18:00:00Z');
  assert.equal(result.sourceUrl, TABLE_18Z);
  assert.deepEqual(calls, [TABLE_18Z]);
});

test('steps back past a header-only file for a slot that has not run yet', async () => {
  const calls: string[] = [];
  const fetcher = fakeFetch({ [TABLE_18Z]: HEADER_ONLY, [TABLE_12Z]: TABLE }, calls);
  const result = await loadNohrscStationSnowdepth(new Date('2026-12-03T18:05:00Z'), fetcher, fetcher);
  assert.equal(result.issuedAt, '2026-12-03T12:00:00Z');
  assert.equal(result.data?.length, 10);
  assert.deepEqual(calls, [TABLE_18Z, TABLE_12Z]);
});

test('falls back to the reports page link when no fixed path answers', async () => {
  const calls: string[] = [];
  const reports = `${BASE}/nsa/reports.html?region=Northeast&var=snowdepth`;
  const fetcher = fakeFetch({ [reports]: REPORTS_LINKS, [TABLE_18Z]: TABLE }, calls);
  // A clock a day ahead: none of its four slots exist.
  const result = await loadNohrscStationSnowdepth(new Date('2026-12-05T01:00:00Z'), fetcher, fetcher);
  assert.equal(result.status, 'ok');
  assert.equal(result.issuedAt, '2026-12-03T18:00:00Z');
  assert.equal(calls.length, 6);
});

test('a timeout stops at once and says why, instead of a generic "could not find"', async () => {
  const calls: string[] = [];
  const result = await loadNohrscStationSnowdepth(
    new Date('2026-12-03T18:39:00Z'),
    async (url) => {
      calls.push(url);
      return { ok: false, error: 'The operation was aborted due to timeout', httpStatus: null, sourceUrl: url };
    },
    async () => assert.fail('reports page should not be tried after a timeout'),
  );
  assert.equal(result.status, 'error');
  assert.equal(result.data, null);
  assert.match(result.error ?? '', /timeout/);
  assert.equal(calls.length, 1);
});

test('every recent table answering with no rows is an empty report, not an error', async () => {
  const files = Object.fromEntries(
    nohrscSnowdepthCandidates(new Date('2026-07-01T12:00:00Z'), 4).map((c) => [`${BASE}${c.path}`, HEADER_ONLY]),
  );
  const fetcher = fakeFetch(files, []);
  const result = await loadNohrscStationSnowdepth(new Date('2026-07-01T12:00:00Z'), fetcher, fetcher);
  assert.equal(result.status, 'ok');
  assert.deepEqual(result.data, []);
});
