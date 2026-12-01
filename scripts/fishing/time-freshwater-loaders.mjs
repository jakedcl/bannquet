/**
 * Cold GIS fan-out timings (no Next cache). Run: npx tsx scripts/fishing/time-freshwater-loaders.mjs
 */
import { performance } from 'node:perf_hooks';
import { fetchNhDashboardRows } from '../../src/lib/fishing/nh-waters.ts';
import { fetchRiDashboardRows } from '../../src/lib/fishing/ri-waters-dem.ts';
import { fetchNhDashboardRows } from '../../src/lib/fishing/nh-waters.ts';
import { fetchRiDashboardRows } from '../../src/lib/fishing/ri-waters-dem.ts';

/** State GIS endpoints with exported fetch helpers (others use the same pattern behind unstable_cache). */
const jobs = [
  ['ri-dem', () => fetchRiDashboardRows()],
  ['nh-waters', () => fetchNhDashboardRows()],
];

async function timeJob([id, run]) {
  const start = performance.now();
  try {
    const result = await run();
    const rows = Array.isArray(result) ? result.length : Array.isArray(result?.rows) ? result.rows.length : null;
    return { id, ms: Math.round(performance.now() - start), ok: true, rows };
  } catch (error) {
    return { id, ms: Math.round(performance.now() - start), ok: false, error: String(error) };
  }
}

const seqStart = performance.now();
for (const job of jobs) await job[1]();
const sequentialMs = Math.round(performance.now() - seqStart);

const parStart = performance.now();
const loaders = await Promise.all(jobs.map(timeJob));
const parallelMs = Math.round(performance.now() - parStart);

loaders.sort((a, b) => b.ms - a.ms);
console.log(JSON.stringify({ sequentialMs, parallelMs, slowest: loaders.slice(0, 5), loaders }, null, 2));