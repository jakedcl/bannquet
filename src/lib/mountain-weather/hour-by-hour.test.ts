import assert from 'node:assert/strict';
import test from 'node:test';
import { buildForecastHours, buildHourColumns, hourlyDays } from '@/lib/mountain-weather/hour-by-hour';
import type { MtnMatrixOverlay } from '@/lib/mountain-weather/mtn-matrix-overlay';
import type { ForecastSnippet, ForecastSpans } from '@/types/weather';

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

test('an NWS amount is shown once across its hours, in the day the chart counts it in', () => {
  const block = (iso: string, value: number): [number, number, number] => [Date.parse(iso), 6, value];
  const spans = {
    // 7 PM to 1 AM, 1 to 7 AM (counted Sunday night), 7 AM to 1 PM ET
    snowIn: [block('2026-12-28T00:00:00Z', 1), block('2026-12-28T06:00:00Z', 2), block('2026-12-28T12:00:00Z', 4)],
  } as unknown as ForecastSpans;
  const hours = buildForecastHours(grid, spans, null, now);
  const sunday = buildHourColumns(hours.filter((h) => h.dayKey === '2026-12-27'), spans, null);
  assert.deepEqual(sunday.filter((c) => c.snow.span > 0).map((c) => [c.hour.label, c.snow.span, c.cell.snowIn]), [['9 PM', 4, 1], ['1 AM', 5, 2]]);
  const monday = buildHourColumns(hours.filter((h) => h.dayKey === '2026-12-28'), spans, null);
  assert.deepEqual([monday[0].hour.label, monday[0].snow, monday[0].cell.snowIn], ['6 AM', { span: 1, elsewhere: true }, null]);
  assert.deepEqual([monday[1].snow.span, monday[1].cell.snowIn, monday[2].snow.span], [6, 4, 0]);
  assert.deepEqual([monday[7].snow, monday[7].cell.snowIn], [{ span: 1, elsewhere: false }, null]);
  assert.equal(monday[0].cell.maxF, monday[0].cell.minF);
});

test('an amount that began before the first hour shown says since when', () => {
  const late = Date.parse('2026-12-28T16:20:00Z'); // 11:20 AM ET
  const spans = {
    snowIn: [[Date.parse('2026-12-28T12:00:00Z'), 6, 2.4], [Date.parse('2026-12-28T18:00:00Z'), 6, 6.3]],
  } as unknown as ForecastSpans;
  const columns = buildHourColumns(buildForecastHours(grid, spans, null, late).filter((h) => h.dayKey === '2026-12-28'), spans, null);
  assert.deepEqual([columns[0].hour.label, columns[0].cell.snowIn, columns[0].snow], ['11 AM', 2.4, { span: 2, elsewhere: false, since: '7 AM' }]);
  assert.deepEqual([columns[2].hour.label, columns[2].snow], ['1 PM', { span: 6, elsewhere: false }]);
});

test('hours stop after the last full day with NWS amounts', () => {
  const hours = buildForecastHours(grid, null, null, now); // Sunday 9 PM to Thursday 1 AM ET
  const water = (endIso: string) =>
    ({ snowIn: [], waterIn: [[Date.parse(endIso) - 6 * HOUR, 6, 0]] }) as unknown as ForecastSpans;
  // Ends 7 AM Tuesday ET, so all of Monday is covered.
  assert.deepEqual([...hourlyDays(hours, water('2026-12-29T12:00:00Z'))], ['2026-12-27', '2026-12-28']);
  // Ends 1 AM Tuesday ET, partway through Monday night.
  assert.deepEqual([...hourlyDays(hours, water('2026-12-29T06:00:00Z'))], ['2026-12-27']);
  // Today always has hours; with no amounts at all, three days do.
  assert.deepEqual([...hourlyDays(hours, water('2026-12-28T03:00:00Z'))], ['2026-12-27']);
  assert.deepEqual([...hourlyDays(hours, null)], ['2026-12-27', '2026-12-28', '2026-12-29']);
});
