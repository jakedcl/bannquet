import assert from 'node:assert/strict';
import test from 'node:test';
import { getMountainPlace } from '@/lib/mountain-weather/places';

test('mountain catalog maps JSON lon to app lng', () => {
  const place = getMountainPlace('ny', 'adirondack-high-peaks', 'mount-marcy');
  assert.ok(place);
  assert.ok(typeof place.lng === 'number' && Number.isFinite(place.lng));
  assert.ok(!('lon' in place));
});