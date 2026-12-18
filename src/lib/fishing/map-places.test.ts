import assert from 'node:assert/strict';
import test from 'node:test';
import { findMountainPlaceFromFiles } from '@/lib/mountain-weather/places-from-files';

test('mountain catalog maps JSON lon to app lng', () => {
  const place = findMountainPlaceFromFiles('mount-marcy');
  assert.ok(place);
  assert.ok(typeof place.lng === 'number' && Number.isFinite(place.lng));
  assert.ok(!('lon' in place));
});