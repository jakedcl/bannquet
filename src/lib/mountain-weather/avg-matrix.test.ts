import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeAvgDateGrids } from '@/lib/mountain-weather/avg-matrix';
import type { AvgDateGrid } from '@/lib/mountain-weather/avg-types';

test('mergeAvgDateGrids concatenates columns and aligns rows by key', () => {
  const a: AvgDateGrid = {
    dateHeading: 'Wed 12/23/26',
    timeLabels: ['7a', '1p'],
    rows: [{ key: 'temp', label: 'Temperature', values: [10, 12] }],
  };
  const b: AvgDateGrid = {
    dateHeading: 'Thu 12/24/26',
    timeLabels: ['7a'],
    rows: [{ key: 'temp', label: 'Temperature', values: [8] }],
  };
  const { columns, rows } = mergeAvgDateGrids([a, b]);
  assert.equal(columns.length, 3);
  assert.equal(columns[0]?.groupLabel, 'Wed 12/23/26');
  assert.equal(columns[2]?.groupLabel, 'Thu 12/24/26');
  assert.equal(rows[0]?.values.join(','), '10,12,8');
});