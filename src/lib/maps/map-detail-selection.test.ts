import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatMapDetailSelection,
  parseMapDetailSelection,
} from '@/lib/maps/map-detail-selection';

test('map detail selection round-trips catalog and community ids', () => {
  const catalog = { scope: 'catalog' as const, id: 'weather_station:KMWN' };
  assert.equal(formatMapDetailSelection(catalog), 'weather_station:KMWN');
  assert.deepEqual(parseMapDetailSelection('weather_station:KMWN'), catalog);

  const pin = { scope: 'community' as const, kind: 'pin' as const, id: 'abc-123' };
  assert.equal(formatMapDetailSelection(pin), 'pin:abc-123');
  assert.deepEqual(parseMapDetailSelection('pin:abc-123'), pin);
});