import assert from 'node:assert/strict';
import test from 'node:test';
import { buildForecastHours } from '@/lib/mountain-weather/hour-by-hour';
import type { MtnMatrixOverlay } from '@/lib/mountain-weather/mtn-matrix-overlay';
import type { ForecastSnippet } from '@/types/weather';

const HOUR = 3_600_000;
const start = Date.parse('2026-12-28T02:00:00Z'); // 9 PM ET
const now = start + 30 * 60_000;
const at = (i: number) => new Date(start + i * HOUR).toISOString();
const grid = Array.from({ length: 80 }, (_, i) => ({
  name: '',
  startTime: at(i - 2),
  temperature: 30,
  windSpeed: '10 mph',
  windDirection: 'N',
  shortForecast: 'Snow',
  precipChance: 40,
})) as ForecastSnippet[];
const overlay = (count: number): MtnMatrixOverlay => ({
  office: 'BTV',
  elevationFt: 5344,
  issuedAt: null,
  iceBlocks: [],
  rows: Array.from({ length: count }, (_, i) => ({
    timeIso: at(i - 3),
    label: '',
    windDirDeg: 90,
    sky: 'Obscured',
    lightning: 'NR',
    tempF: 20,
    windMph: 41,
    gustMph: 54,
    windChillF: 6,
    precipPct: 94,
  })),
});

test('a peak uses its summit forecast as long as it runs, then the grid, with no hour twice', () => {
  const hours = buildForecastHours(grid, null, overlay(24), now);
  assert.equal(hours.filter((h) => h.from === 'summit').length, 21);
  assert.equal(new Set(hours.map((h) => h.timeMs)).size, hours.length);
  assert.deepEqual(hours.slice(19, 23).map((h) => h.from), ['summit', 'summit', 'grid', 'grid']);
  assert.deepEqual([hours[0].label, hours[0].tempF, hours[0].windDir, hours[0].shortForecast], ['9 PM', 20, 'E', 'Snow']);
});

test('the small hours belong to the evening before, as in the chart', () => {
  const hours = buildForecastHours(grid, null, null, now);
  assert.ok(hours.every((h) => h.from === 'grid'));
  const sunday = hours.filter((h) => h.dayKey === '2026-12-27');
  assert.deepEqual([sunday.length, sunday[0].label, sunday[8].label], [9, '9 PM', '5 AM']);
  assert.equal(hours.filter((h) => h.dayKey === '2026-12-28').length, 24);
});
