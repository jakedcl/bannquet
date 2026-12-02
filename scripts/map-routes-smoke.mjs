#!/usr/bin/env node
/**
 * HTTP smoke for maps step 1 — run against `next start` (default http://127.0.0.1:3000).
 * Usage: node scripts/map-routes-smoke.mjs [baseUrl]
 */
const BASE = (process.argv[2] ?? 'http://127.0.0.1:3000').replace(/\/$/, '');

const cases = [
  { path: '/map', expectBody: 'Pick a map' },
  { path: '/map/community', expectBody: 'map-bleed' },
  { path: '/map/weather', expectBody: 'map-bleed' },
  { path: '/map/fishing', expectBody: 'map-bleed' },
  { path: '/map/backcountry', expectBody: 'map-bleed' },
  { path: '/map?pin=test-pin', expectStatus: 307, follow: '/map/community' },
  { path: '/map?basemap=fishing', expectStatus: 307, follow: '/map/fishing' },
  { path: '/weather/map', expectStatus: 307, follow: '/map/weather' },
  { path: '/pins', expectBody: 'Name' },
  { path: '/routes', expectBody: 'Route' },
];

let failed = 0;

for (const row of cases) {
  const url = `${BASE}${row.path}`;
  const res = await fetch(url, { redirect: 'manual' });
  const status = res.status;
  const loc = res.headers.get('location') ?? '';
  const body = await res.text();

  if (row.expectStatus) {
    if (status !== row.expectStatus) {
      console.error(`FAIL ${row.path}: status ${status}, expected ${row.expectStatus}`);
      failed += 1;
      continue;
    }
    if (row.follow && !loc.includes(row.follow)) {
      console.error(`FAIL ${row.path}: location ${loc}, expected *${row.follow}*`);
      failed += 1;
      continue;
    }
    console.log(`OK ${row.path} → ${row.follow ?? loc}`);
    continue;
  }

  if (status !== 200) {
    console.error(`FAIL ${row.path}: status ${status}`);
    failed += 1;
    continue;
  }
  if (row.expectBody && !body.includes(row.expectBody)) {
    console.error(`FAIL ${row.path}: body missing "${row.expectBody}"`);
    failed += 1;
    continue;
  }
  console.log(`OK ${row.path}`);
}

if (failed > 0) process.exit(1);
console.log(`All ${cases.length} checks passed.`);