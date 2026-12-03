import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { matchesStationQuery, stationSearchText } from './station-search';
import type { ExtremeStation } from '@/lib/weather-extremes';

const tuckerman: ExtremeStation = {
  source: 'MWO',
  stationId: 'TUCK',
  name: 'Tuckerman Headwall',
  tag: 'Mountainside',
  state: 'NH',
  elevationFt: 5240,
  temperature: 22,
  windChill: 10,
  windSpeed: 28,
  windGust: 41,
};

const washington: ExtremeStation = {
  source: 'NWS',
  stationId: 'KMWN',
  name: 'Mount Washington',
  tag: 'Summit',
  state: 'NH',
  elevationFt: 6262,
  temperature: 14,
  windChill: -6,
  windSpeed: 52,
  windGust: 68,
};

test('stationSearchText includes station name, ID, state, tag, and source', () => {
  const text = stationSearchText(tuckerman);
  assert.match(text, /Tuckerman Headwall/);
  assert.match(text, /TUCK/);
  assert.match(text, /NH/);
  assert.match(text, /Mountainside/);
  assert.match(text, /MW Mesonet/);
});

test('matchesStationQuery matches station name and station ID case-insensitively', () => {
  assert.equal(matchesStationQuery(tuckerman, 'tuckerman'), true);
  assert.equal(matchesStationQuery(tuckerman, '  TUCKERMAN  '), true);
  assert.equal(matchesStationQuery(tuckerman, 'tuck'), true);
  assert.equal(matchesStationQuery(washington, 'kmwn'), true);
  assert.equal(matchesStationQuery(washington, 'KMWN'), true);
  assert.equal(matchesStationQuery(washington, 'tuckerman'), false);
  assert.equal(matchesStationQuery(washington, ''), true);
});

test('StationsTable opens unfolded by default', () => {
  const file = path.join(process.cwd(), 'src/components/weather/StationsTable.tsx');
  const src = readFileSync(file, 'utf8');
  assert.doesNotMatch(src, /\n\s*collapsed\b/);
  assert.match(src, /stationSearchText/);
});
