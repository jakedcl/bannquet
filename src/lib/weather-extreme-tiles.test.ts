import assert from 'node:assert/strict';
import test from 'node:test';
import { extremeTiles } from '@/lib/weather-extreme-tiles';

const stat = (label: string, value: string) => ({ label, value, location: 'Somewhere' });

test('tiles run warmest, coldest, windiest, then the deeper snow report', () => {
  const tiles = extremeTiles([
    stat('HIGHEST WIND', '63 mph, gusts 72'),
    stat('HIGHEST TEMP', '46°F'),
    stat('LOWEST TEMP', '8°F'),
    stat('DEEPEST SNOW', '18 in'),
    stat('DEEPEST SNOW, DAILY REPORT', '22 in'),
  ]);
  assert.deepEqual(tiles.map((t) => [t.kind, t.stat.value]), [
    ['warmest', '46°F'],
    ['coldest', '8°F'],
    ['windiest', '63 mph, gusts 72'],
    ['snow', '22 in'],
  ]);
});

test('a live sensor deeper than the daily report wins, and missing stats leave no tile', () => {
  const tiles = extremeTiles([stat('DEEPEST SNOW', '30 in'), stat('DEEPEST SNOW, DAILY REPORT', '22 in')]);
  assert.deepEqual(tiles.map((t) => t.stat.value), ['30 in']);
  assert.deepEqual(extremeTiles([]), []);
});
