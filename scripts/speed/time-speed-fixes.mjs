/**
 * Timings for the speed pass (cold loaders, optional HTTP to local dev).
 * Run: npx tsx scripts/speed/time-speed-fixes.mjs
 * With dev server: BASE=http://127.0.0.1:3000 npx tsx scripts/speed/time-speed-fixes.mjs
 */
import { performance } from 'node:perf_hooks';
import { assembleSaltwaterRows } from '../../src/lib/fishing/saltwater-rows.ts';
import { fetchSaltwaterGis } from '../../src/lib/fishing/saltwater-waters-gis.ts';
import { slimSaltwaterRow } from '../../src/lib/fishing/saltwater-board-query.ts';
import { loadWeatherExtremes } from '../../src/lib/weather-extremes.ts';

async function timeLabel(label, fn) {
  const start = performance.now();
  let extra = {};
  try {
    const result = await fn();
    if (typeof result === 'number') extra = { count: result };
    else if (Array.isArray(result)) extra = { rows: result.length };
    else if (result && typeof result === 'object' && 'rows' in result) {
      extra = { rows: result.rows.length };
    }
    return { label, ms: Math.round(performance.now() - start), ok: true, ...extra };
  } catch (error) {
    return { label, ms: Math.round(performance.now() - start), ok: false, error: String(error) };
  }
}

async function timeFetch(path) {
  const base = process.env.BASE ?? '';
  if (!base) return { label: `http ${path}`, ms: 0, ok: false, error: 'set BASE to measure HTTP' };
  const url = `${base.replace(/\/$/, '')}${path}`;
  const start = performance.now();
  try {
    const response = await fetch(url);
    const bytes = Number(response.headers.get('content-length')) || (await response.arrayBuffer()).byteLength;
    return {
      label: `http ${path}`,
      ms: Math.round(performance.now() - start),
      ok: response.ok,
      status: response.status,
      bytes,
    };
  } catch (error) {
    return { label: `http ${path}`, ms: Math.round(performance.now() - start), ok: false, error: String(error) };
  }
}

const gisStart = performance.now();
const gis = await fetchSaltwaterGis();
const gisMs = Math.round(performance.now() - gisStart);
const assembled = assembleSaltwaterRows('all', gis.features);
const slim = assembled.rows.map(slimSaltwaterRow);
const slimJsonBytes = Buffer.byteLength(JSON.stringify(slim));
const fullJsonBytes = Buffer.byteLength(JSON.stringify(assembled.rows));

const timings = [
  { label: 'saltwater GIS fan-out (parallel)', ms: gisMs, ok: true, features: gis.features.length },
  { label: 'saltwater assemble all rows', ms: 0, rows: assembled.rows.length },
  { label: 'saltwater wire JSON bytes', ms: 0, bytes: slimJsonBytes },
  { label: 'saltwater full row JSON bytes', ms: 0, bytes: fullJsonBytes },
  await timeLabel('weather extremes (cached path)', () => loadWeatherExtremes()),
  await timeFetch('/api/weather/extremes?headline=1'),
  await timeFetch('/api/weather/extremes'),
  await timeFetch('/api/fishing/saltwater-places?state=all'),
];

console.log(JSON.stringify({ timings, savings: { saltwaterJson: fullJsonBytes - slimJsonBytes } }, null, 2));