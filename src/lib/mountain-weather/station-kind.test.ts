import assert from 'node:assert/strict';
import test from 'node:test';
import { stationKindLabel } from '@/lib/mountain-weather/station-kind';

test('only a weather station that reported within the hour is called live', () => {
  assert.deepEqual(stationKindLabel('station', true, 4), { text: 'Live weather station', live: true });
  assert.deepEqual(stationKindLabel('station', true, 60), { text: 'Weather station', live: false });
  assert.deepEqual(stationKindLabel('station', true, null), { text: 'Weather station', live: false });
  assert.deepEqual(stationKindLabel('station', false, 4), { text: 'Weather station', live: false });
});

test('observer and snow reports are never called live', () => {
  assert.deepEqual(stationKindLabel('observer', true, 4), { text: 'Observer report', live: false });
  assert.deepEqual(stationKindLabel('snow', true, 4), { text: 'Snow report', live: false });
});
