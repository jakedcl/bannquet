import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { MapObject } from '@/lib/maps/objects/types';
import { communityLegendTotalCounts, weatherLegendTotalCounts } from '@/lib/maps/unified-map-legend-totals';
import { unifiedRouteActivityId } from '@/lib/maps/unified-map-legend-migrate';

describe('unified legend totals', () => {
  test('community totals count full object list', () => {
    const objects: MapObject[] = [
      { type: 'photo', id: 'p1', name: 'p', locationKind: 'point', geometry: { kind: 'point', lng: 0, lat: 0 }, parentPlaceId: null, source: 't', link: '/', status: null, linkOnly: false, updatedAt: null },
      { type: 'route', id: 'r1', name: 'r', locationKind: 'point', geometry: { kind: 'point', lng: 0, lat: 0 }, parentPlaceId: null, source: 't', link: '/', status: 'hike', linkOnly: false, updatedAt: null },
    ];
    const totals = communityLegendTotalCounts(objects);
    assert.equal(totals.photos, 1);
    assert.equal(totals[unifiedRouteActivityId('hike')], 1);
  });

  test('weather totals come from static object inventory', () => {
    const objects: MapObject[] = [
      {
        type: 'weather-place',
        id: 'w1',
        name: 'w',
        locationKind: 'point',
        geometry: { kind: 'point', lng: 0, lat: 0 },
        parentPlaceId: null,
        source: 't',
        link: '/',
        status: null,
        linkOnly: false,
        updatedAt: null,
      },
    ];
    const totals = weatherLegendTotalCounts(objects);
    assert.ok((totals.places ?? 0) >= 1);
  });
});