import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveSaltwaterPlace } from '@/lib/fishing/saltwater-place';
import { shoreSpotsNear } from '@/lib/fishing/saltwater-nearby-shore';

test('Great Kills station lists nearby Staten Island shore spots', () => {
  const station = resolveSaltwaterPlace('great-kills');
  const near = shoreSpotsNear(station.lat, station.lon, 15, 5);
  assert.ok(near.length >= 3);
  assert.ok(near.some((spot) => spot.slug === 'great-kills'));
});