import assert from 'node:assert/strict';
import test from 'node:test';
import { backcountryFeaturesToHubItems, backcountryHubGroupForKind } from './map-hub-backcountry-index';
import type { BackcountryFeatureProperties } from '@/lib/backcountry/types';

test('backcountryHubGroupForKind maps legend families', () => {
  assert.equal(backcountryHubGroupForKind('at_trail'), 'backcountry_trails');
  assert.equal(backcountryHubGroupForKind('public_land'), 'backcountry_land');
  assert.equal(backcountryHubGroupForKind('shelter'), 'backcountry_sites');
  assert.equal(backcountryHubGroupForKind('park_boundary'), null);
});

test('backcountryFeaturesToHubItems builds searchable rows', () => {
  const feature: GeoJSON.Feature<GeoJSON.Point, BackcountryFeatureProperties> = {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [-73.9, 44.2] },
    properties: {
      kind: 'shelter',
      name: 'Lake Colden',
      source: 'ny-dec',
      state: 'NY',
      href: '',
      objectId: '42',
    },
  };
  const items = backcountryFeaturesToHubItems([feature]);
  assert.equal(items.length, 1);
  assert.equal(items[0]?.group, 'backcountry_sites');
  assert.equal(items[0]?.title, 'Lake Colden');
  assert.ok(items[0]?.mapHref?.startsWith('/map?'));
  assert.ok(items[0]?.mapHref?.includes('preset=hike'));
});