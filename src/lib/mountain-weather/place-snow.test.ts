import assert from 'node:assert/strict';
import test from 'node:test';
import type { NohrscStationRow } from '@/lib/mountain-weather/parse/nohrsc-stations';
import { snowChipAt } from './place-snow';

const NOW = Date.parse('2026-12-11T12:00:00Z');
const row = (over: Partial<NohrscStationRow>): NohrscStationRow => ({
  stationId: 'a', name: 'Sensor', lat: 44.1, lon: -73.9, elevationFt: 2000, element: 'snowdepth',
  reportTimeUtc: '2026-12-11T06:00:00Z', amountIn: 8, amountDisplay: '8', source: 'NOHRSC', ...over,
});
const marcy = { lat: 44.1, lng: -73.92, elevationFt: 2500 };

test('nearest close snow-depth sensor gives a measured chip', () => {
  const chip = snowChipAt([row({}), row({ stationId: 'b', amountIn: 20, lat: 44.2 })], marcy, NOW);
  assert.equal(chip?.label, '8 in snow');
});
test('too far, too different in height, too old, bare ground or not depth give no chip', () => {
  assert.equal(snowChipAt([row({ lat: 45.5 })], marcy, NOW), null);
  assert.equal(snowChipAt([row({ elevationFt: 500 })], marcy, NOW), null);
  assert.equal(snowChipAt([row({ reportTimeUtc: '2026-12-01T06:00:00Z' })], marcy, NOW), null);
  assert.equal(snowChipAt([row({ amountIn: 0 })], marcy, NOW), null);
  assert.equal(snowChipAt([row({ element: 'snowfall' })], marcy, NOW), null);
});
