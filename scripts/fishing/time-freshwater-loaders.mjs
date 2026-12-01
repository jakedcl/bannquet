/**
 * Cold upstream timings for All / All (no Next cache). Run:
 *   npx tsx scripts/fishing/time-freshwater-loaders.mjs
 */
import { performance } from 'node:perf_hooks';
import { easternMonthDay } from '../../src/lib/fishing/daily-stats.ts';
import { loadDailyMedians } from '../../src/lib/fishing/usgs-median-store.ts';
import { fetchCtDashboardRows } from '../../src/lib/fishing/ct-waters-deep.ts';
import { fetchFishingLakes } from '../../src/lib/fishing/lakes.ts';
import { fetchMaDashboardRows } from '../../src/lib/fishing/ma-waters.ts';
import { fetchMeDashboardRows } from '../../src/lib/fishing/me-waters-dashboard.ts';
import { fetchNhDashboardRows } from '../../src/lib/fishing/nh-waters.ts';
import { fetchNjDashboardRows } from '../../src/lib/fishing/nj-waters.ts';
import { fetchNyDecDashboardRows } from '../../src/lib/fishing/ny-waters-dec.ts';
import { fetchPaPfbcDashboardRows } from '../../src/lib/fishing/pa-waters-pfbc.ts';
import { fetchParking } from '../../src/lib/fishing/pfr.ts';
import { fetchRiDashboardRows } from '../../src/lib/fishing/ri-waters-dem.ts';
import { fetchActualStocking, fetchMaineStocking } from '../../src/lib/fishing/stocking.ts';
import { fetchGaugeSource } from '../../src/lib/fishing/usgs.ts';
import { fetchVtDashboardRows } from '../../src/lib/fishing/vt-waters.ts';
import { assembleFreshwaterRows } from '../../src/lib/fishing/freshwater-rows.ts';
import { rowsForBoardCache } from '../../src/lib/fishing/freshwater-board-cache.ts';
import { withVerdicts } from '../../src/lib/fishing/flow-verdict.ts';

const now = Date.now();

async function timeJob(id, run) {
  const start = performance.now();
  try {
    const result = await run();
    const rows = Array.isArray(result) ? result.length : Array.isArray(result?.rows) ? result.rows.length : null;
    return { id, ms: Math.round(performance.now() - start), ok: true, rows, result };
  } catch (error) {
    return { id, ms: Math.round(performance.now() - start), ok: false, error: String(error), result: null };
  }
}

const wallStart = performance.now();

const parallelStart = performance.now();
const jobs = await Promise.all([
  timeJob('usgs-gauges', () => fetchGaugeSource(now)),
  timeJob('ny-lakes', () => fetchFishingLakes()),
  timeJob('ny-stocking', () => fetchActualStocking()),
  timeJob('ny-dec', () => fetchNyDecDashboardRows()),
  timeJob('nj-waters', () => fetchNjDashboardRows()),
  timeJob('ri-dem', () => fetchRiDashboardRows()),
  timeJob('nh-waters', () => fetchNhDashboardRows()),
  timeJob('ct-deep', () => fetchCtDashboardRows()),
  timeJob('vt-waters', () => fetchVtDashboardRows()),
  timeJob('ma-waters', () => fetchMaDashboardRows()),
  timeJob('pa-pfbc', () => fetchPaPfbcDashboardRows()),
  timeJob('me-dashboard', () => fetchMeDashboardRows()),
  timeJob('me-stocking', () => fetchMaineStocking()),
  timeJob('ny-parking', () => fetchParking()),
]);
const parallelMs = Math.round(performance.now() - parallelStart);

const byId = Object.fromEntries(jobs.map((job) => [job.id, job.result]));
const gauges = byId['usgs-gauges'] ?? [];
const siteList = gauges.map((gauge) => gauge.site);
const { month, day } = easternMonthDay(now);
const mediansTiming = await timeJob('usgs-medians-read', () => loadDailyMedians(siteList, month, day));
const nyStock = byId['ny-stocking'];
const maine = byId['me-stocking'];
const parking = byId['ny-parking'];

const shapeStart = performance.now();
const listing = assembleFreshwaterRows('all', 'all', {
  gauges: withVerdicts(gauges, mediansTiming.result ?? {}), // store read, not USGS
  lakes: byId['ny-lakes'] ?? [],
  nyStocking: nyStock?.rows ?? [],
  meStocking: maine?.rows ?? [],
  nyDec: byId['ny-dec'] ?? [],
  njWaters: byId['nj-waters'] ?? [],
  meDashboard: byId['me-dashboard'] ?? [],
  nhWaters: byId['nh-waters'] ?? [],
  ctDeep: byId['ct-deep'] ?? [],
  ma: byId['ma-waters'] ?? [],
  paPfbc: byId['pa-pfbc'] ?? [],
  riDem: byId['ri-dem'] ?? [],
  parking: parking?.areas ?? [],
  vt: byId['vt-waters'] ?? [],
  stockingYear: nyStock?.year ?? null,
});
const slim = rowsForBoardCache('summary', listing.rows);
const shapeMs = Math.round(performance.now() - shapeStart);

const loaders = [...jobs, mediansTiming].map(({ id, ms, ok, rows, error }) => ({ id, ms, ok, rows, error }));
loaders.sort((a, b) => b.ms - a.ms);

console.log(
  JSON.stringify(
    {
      parallelUpstreamMs: parallelMs,
      mediansMs: mediansTiming.ms,
      assembleRowsMs: shapeMs,
      totalWallMs: Math.round(performance.now() - wallStart),
      rowCount: listing.rows.length,
      fullRowsJsonBytes: Buffer.byteLength(JSON.stringify(listing.rows), 'utf8'),
      slimRowsJsonBytes: Buffer.byteLength(JSON.stringify(slim), 'utf8'),
      slowest: loaders.slice(0, 6),
      loaders,
    },
    null,
    2,
  ),
);