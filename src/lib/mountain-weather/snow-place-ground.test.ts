import assert from 'node:assert/strict';
import test from 'node:test';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import {
  dedupeSnowGround,
  fieldsFromMeasured,
  groupSnowGround,
  quietReason,
  snowPlacementLine,
} from '@/lib/mountain-weather/snow-place-ground';
import type { SnowGroundReading } from '@/lib/mountain-weather/snow-types';

function reading(over: Partial<MeasuredStation>): MeasuredStation {
  return {
    source: 'OBSERVER',
    stationId: 'X1',
    name: 'Somewhere (observer)',
    tag: 'Weather station',
    state: 'NY',
    elevationFt: 1800,
    observedAt: '2026-12-03T12:00:00Z',
    ageMinutes: 60,
    stale: false,
    temperature: null,
    windChill: null,
    windSpeed: null,
    windGust: null,
    ...over,
  };
}

function row(over: Partial<SnowGroundReading>): SnowGroundReading {
  return {
    stationId: 'A',
    name: 'A',
    operator: 'Op',
    relay: null,
    kind: 'measured',
    distanceMi: 5,
    elevationFt: 2000,
    elevationDiffFt: -1000,
    observedAt: null,
    observedAtEt: null,
    ageMinutes: 30,
    stale: false,
    fields: [{ label: 'Snow depth', value: '10 in', element: 'snowdepth' }],
    href: null,
    sourceHref: null,
    dedupeKey: 'x:A',
    ...over,
  };
}

test('observer fields: depth, new snow and precipitation exactly as reported', () => {
  const fields = fieldsFromMeasured(reading({ observer: true, snowDepthIn: 7, columns: { snowfallDay: 2, precipDay: 0.15 } }));
  assert.deepEqual(
    fields.map((f) => [f.label, f.value]),
    [
      ['Snow depth', '7 in'],
      ['New snow', '2.0 in'],
      ['Precipitation', '0.15 in'],
    ],
  );
});

test('sensor stations do not show a precipitation running total', () => {
  const fields = fieldsFromMeasured(reading({ source: 'NYSM', observer: false, snowDepthIn: 3, columns: { precipDay: 0.4 } }));
  assert.deepEqual(fields.map((f) => f.label), ['Snow depth']);
});

test('zero snow depth is a reading, not missing', () => {
  assert.equal(fieldsFromMeasured(reading({ snowDepthIn: 0 }))[0]?.value, '0 in');
});

test('groups: sensors and observers with numbers, nearest first; the rest are quiet', () => {
  const groups = groupSnowGround([
    row({ stationId: 'far', name: 'Far', distanceMi: 9 }),
    row({ stationId: 'near', name: 'Near', distanceMi: 1 }),
    row({ stationId: 'obs', name: 'Obs', kind: 'manual' }),
    row({ stationId: 'quiet', name: 'Quiet', fields: [] }),
  ]);
  assert.deepEqual(groups.measured.map((r) => r.stationId), ['near', 'far']);
  assert.deepEqual(groups.manual.map((r) => r.stationId), ['obs']);
  assert.deepEqual(groups.quiet.map((r) => r.stationId), ['quiet']);
});

test('one row per station: the first source wins', () => {
  const rows = dedupeSnowGround([row({ stationId: 'LPLN6', dedupeKey: 'live:LPLN6' }), row({ stationId: 'lpln6', dedupeKey: 'bind:LPLN6' })]);
  assert.deepEqual(rows.map((r) => r.dedupeKey), ['live:LPLN6']);
});

test('placement line uses the Live tab wording', () => {
  assert.equal(
    snowPlacementLine({ distanceMi: 2.2, elevationFt: 1877, elevationDiffFt: -3280 }, { isBase: false }),
    '3.5 km (2.2 mi) from this summit · 1,877 ft at station · 3,280 ft lower than this summit · large elevation gap',
  );
  assert.equal(
    snowPlacementLine({ distanceMi: 0, elevationFt: 6288, elevationDiffFt: 0 }, { isBase: false }),
    'Right here · 6,288 ft at station · about level with this summit',
  );
  assert.match(snowPlacementLine({ distanceMi: 20, elevationFt: null, elevationDiffFt: null }, { isBase: true }), /from this place · distant/);
});

test('quiet reasons say what is missing', () => {
  assert.equal(quietReason({ ageMinutes: null, stale: true }), 'No report lately');
  assert.equal(quietReason({ ageMinutes: 3000, stale: true }), 'No recent report (last one 2 d 2 h ago)');
  assert.equal(quietReason({ ageMinutes: 90, stale: false }), 'Latest report (1 h 30 min ago) has no snow or precipitation');
});
