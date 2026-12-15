import assert from 'node:assert/strict';
import test from 'node:test';
import { unifiedMapDeepLink } from '@/lib/maps/map-scene/deep-link';

test('unifiedMapDeepLink uses layers= instead of preset=', () => {
  const href = unifiedMapDeepLink({ mapId: 'community', lat: 44.1, lng: -73.9 });
  assert.ok(href?.startsWith('/map?'));
  assert.ok(href?.includes('layers='));
  assert.equal(href?.includes('preset='), false);
});

test('unifiedMapDeepLink keeps selection query keys', () => {
  const href = unifiedMapDeepLink({
    mapId: 'community',
    lat: 44.1,
    lng: -73.9,
    selection: { kind: 'photo', id: 'abc' },
  });
  assert.ok(href?.includes('photo=abc'));
});