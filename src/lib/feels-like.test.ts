import assert from 'node:assert/strict';
import test from 'node:test';
import { forecastFeelsLikeF, gridValueAt } from './feels-like';

test('forecast feels-like uses only NWS apparent temperature', () => {
  assert.equal(forecastFeelsLikeF(34.6), 35);
  assert.equal(forecastFeelsLikeF(null), null);
  assert.equal(forecastFeelsLikeF(Number.NaN), null);
});

test('gridValueAt chooses the value valid at now', () => {
  const now = Date.parse('2026-11-04T11:00:00.000Z');
  const series = [
    { validTime: '2026-11-04T10:00:00+00:00/PT2H', value: 10 },
    { validTime: '2026-11-04T12:00:00+00:00/PT2H', value: 20 },
  ];
  assert.equal(gridValueAt(series, now), 10);
});