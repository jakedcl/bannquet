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

test('a peak with a summit forecast shows every hour left in it, from now', () => {
  const { source, hours } = buildForecastHours(grid, null, overlay(48), now);
  assert.equal(source, 'summit');
  assert.equal(hours.length, 45);
  assert.deepEqual([hours[0].label, hours[0].dayKey, hours[0].night], ['9 PM', '2026-12-27', true]);
  assert.deepEqual([hours[0].tempF, hours[0].windMph, hours[0].windDir, hours[0].shortForecast], [20, 41, 'E', 'Snow']);
  assert.equal(hours[3].dayKey, '2026-12-28');
});

test('other places, and a nearly used-up summit forecast, show 48 grid hours', () => {
  for (const mtn of [null, overlay(6)]) {
    const { source, hours } = buildForecastHours(grid, null, mtn, now);
    assert.equal(source, 'grid');
    assert.equal(hours.length, 48);
    assert.equal(hours[0].tempF, 30);
  }
});
