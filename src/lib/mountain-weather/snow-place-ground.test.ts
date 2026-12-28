import assert from 'node:assert/strict';
import test from 'node:test';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import {
  bestSnowGroundForHeader,
  dedupeSnowGround,
  fieldsFromMeasured,
  formatSnowAgeAgo,
  groupSnowGround,
  quietReason,
  snowGroundReadingLine,
  snowPlacementLine,
  snowRowCompactMeta,
  sortedSnowGroundReporting,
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

test('sortedSnowGroundReporting ranks by distance, not measured vs manual', () => {
  const rows = sortedSnowGroundReporting([
    row({ stationId: 'berlin', name: 'BERLIN', distanceMi: 13.9, kind: 'measured', fields: [{ label: 'Snow depth', value: '3 in', element: 'snowdepth' }] }),
    row({ stationId: 'pinkham', name: 'Pinkham Notch', distanceMi: 2.7, kind: 'manual' }),
    row({ stationId: 'north', name: 'NORTH CONWAY', distanceMi: 17.1, kind: 'measured', fields: [{ label: 'Snow depth', value: '1 in', element: 'snowdepth' }] }),
  ]);
  assert.deepEqual(rows.map((r) => r.stationId), ['pinkham', 'berlin', 'north']);
});

test('bestSnowGroundForHeader prefers nearest non-stale station', () => {
  const best = bestSnowGroundForHeader([
    row({ stationId: 'berlin', distanceMi: 13.9, stale: false, fields: [{ label: 'Snow depth', value: '3 in', element: 'snowdepth' }] }),
    row({ stationId: 'pinkham', name: 'Pinkham Notch', distanceMi: 2.7, kind: 'manual' }),
  ]);
  assert.equal(best?.stationId, 'pinkham');
});

test('formatSnowAgeAgo uses h/d suffixes, not bare minutes beside inches', () => {
  assert.equal(formatSnowAgeAgo(25), '25m ago');
  assert.equal(formatSnowAgeAgo(492), '8h ago');
  assert.equal(formatSnowAgeAgo(60 * 26), '1d ago');
});

test('snowRowCompactMeta is imperial and compact', () => {
  assert.equal(
    snowRowCompactMeta({ distanceMi: 2.7, elevationFt: 2454, elevationDiffFt: -3834, kind: 'manual' }),
    '2.7 mi · 2,454 ft (-3,834 ft) · Manual',
  );
});

test('snowGroundReadingLine joins fields inline', () => {
  assert.equal(
    snowGroundReadingLine(
      row({
        fields: [
          { label: 'Snow depth', value: '10 in', element: 'snowdepth' },
          { label: 'New snow', value: '0.0 in', element: 'snowfall' },
          { label: 'Precipitation', value: '0.00 in', element: 'precip' },
        ],
      }),
    ),
    '10 in snow depth · 0.0 in new · 0.00 in precip',
  );
});

test('a close sensor read half an hour ago beats a far daily report from this morning', () => {
  const depth = (value: string) => [{ label: 'Snow depth', value, element: 'snowdepth' as const }];
  const daily = row({ stationId: 'carroll', distanceMi: 9.2, stale: false, ageMinutes: 840, kind: 'manual', fields: depth('1 in') });
  const sensor = row({ stationId: 'HEAD', distanceMi: 0.7, stale: true, ageMinutes: 34, fields: depth('2.6 in') });
  assert.equal(bestSnowGroundForHeader([daily, sensor])?.stationId, 'HEAD');
  assert.equal(bestSnowGroundForHeader([daily, { ...sensor, ageMinutes: 2000 }])?.stationId, 'carroll');
});
