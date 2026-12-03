import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import {
  fetchCoopsScalar,
  fetchCoopsWind,
  fetchCoopsWaterLevelObserved,
  fetchCoopsPredictionsNear,
  nearestPredictionFeet,
} from '@/lib/fishing/coops-datagetter';
import {
  harborMeasuredRelevant,
  nearestHarborMetStation,
  NY_HARBOR_MET_STATIONS,
  fishingNyHarborActiveForBbox,
} from '@/lib/fishing/coops-ny-harbor';
import { readHarborMet } from '@/lib/fishing/coops-ny-harbor-measured';
import { loadCoopsNyHarborFishing } from '@/lib/fishing/coops-ny-harbor-fishing';
import { NOT_REPORTED_LABEL } from '@/lib/fishing/coops-ny-harbor-measured';
import { FISHING_SANDY_HOOK_TEST_BBOX } from '@/lib/fishing/fishing-gis-types';

const here = dirname(fileURLToPath(import.meta.url));
const FIXTURE = join(here, 'fixtures/ny-harbor');

function fixtureResponse(name: string): Response {
  const body = readFileSync(join(FIXTURE, name), 'utf8');
  return new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } });
}

const mockFetch: typeof fetch = async (input) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
  if (url.includes('8530973') && url.includes('product=wind')) return fixtureResponse('8530973-wind.json');
  if (url.includes('8530973') && url.includes('product=air_temperature')) return fixtureResponse('8530973-air_temperature.json');
  if (url.includes('8530973') && url.includes('product=air_pressure')) return fixtureResponse('8530973-air_pressure.json');
  if (url.includes('8519532') && url.includes('product=wind')) return fixtureResponse('8519532-wind.json');
  if (url.includes('8518750') && url.includes('product=water_level')) return fixtureResponse('8518750-water_level.json');
  if (url.includes('8518750') && url.includes('product=predictions')) return fixtureResponse('8518750-predictions.json');
  if (url.includes('8531680') && url.includes('product=water_level')) return fixtureResponse('8531680-water_level.json');
  return new Response(JSON.stringify({ error: { message: 'unexpected url in test' } }), { status: 200 });
};

test('nearest harbor met for Great Kills is a verified PORTS station', () => {
  const station = nearestHarborMetStation(40.5433, -74.14);
  assert.ok(['8530973', '8519532'].includes(station.id));
});

test('harbor relevance covers Staten Island tide places', () => {
  assert.equal(harborMeasuredRelevant(40.5433, -74.14), true);
  assert.equal(harborMeasuredRelevant(44.9, -66.98), false);
});

test('coops datagetter parses recorded Robbins Reef wind and air', async () => {
  const wind = await fetchCoopsWind('8530973', { fetch: mockFetch, now: Date.parse('2026-12-02T00:30:00Z') });
  assert.equal(wind.ok, true);
  if (wind.ok) assert.match(wind.row.text, /mph/);

  const air = await fetchCoopsScalar('8530973', 'air_temperature', {}, { fetch: mockFetch, now: Date.parse('2026-12-02T00:30:00Z') });
  assert.equal(air.ok, true);
  if (air.ok) assert.equal(air.row.value, 45.1);
});

test('Mariners Harbor marks air temp and pressure as not reported', async () => {
  const bundle = await readHarborMet(40.6383, -74.16, { fetch: mockFetch, now: Date.parse('2026-12-02T00:30:00Z') });
  assert.equal(bundle.station.id, '8519532');
  assert.equal(bundle.airTemperature.notReported, true);
  assert.equal(bundle.barometricPressure.notReported, true);
  assert.equal(bundle.wind.reported, true);
});

test('water level pairs observed with nearest prediction time', async () => {
  const obs = await fetchCoopsWaterLevelObserved('8518750', { fetch: mockFetch, now: Date.now() });
  assert.equal(obs.ok, true);
  if (!obs.ok) return;
  const pred = nearestPredictionFeet(obs.row.at, JSON.parse(readFileSync(join(FIXTURE, '8518750-predictions.json'), 'utf8')).predictions);
  assert.ok(pred != null && Number.isFinite(pred));
  const near = await fetchCoopsPredictionsNear('8518750', obs.row.at, { fetch: mockFetch });
  assert.equal(near, pred);
});

test('map loader returns harbor legend kinds in Sandy Hook bbox', async () => {
  const realFetch = globalThis.fetch;
  globalThis.fetch = mockFetch;
  let body: Awaited<ReturnType<typeof loadCoopsNyHarborFishing>>;
  try {
    body = await loadCoopsNyHarborFishing({
      bbox: FISHING_SANDY_HOOK_TEST_BBOX,
      zoom: 11,
    });
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.ok((body.counts.harbor_met ?? 0) >= 2);
  assert.ok((body.counts.harbor_water_level ?? 0) >= 2);
  const mariners = body.features.find((f) => f.properties?.objectId === '8519532');
  assert.ok(mariners?.properties?.detail?.includes(NOT_REPORTED_LABEL));
});

test('fishingNyHarborActiveForBbox is false in the Berkshires', () => {
  assert.equal(fishingNyHarborActiveForBbox('-73.05,42.35,-72.55,42.70'), false);
  assert.equal(fishingNyHarborActiveForBbox(FISHING_SANDY_HOOK_TEST_BBOX), true);
});

test('catalog lists both PORTS met stations', () => {
  assert.deepEqual(
    NY_HARBOR_MET_STATIONS.map((s) => s.id).sort(),
    ['8519532', '8530973'],
  );
});