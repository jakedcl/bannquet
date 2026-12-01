import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { dedupeFishingPointFeatures } from './fishing-gis-client';
import type { FishingGisProperties } from './fishing-gis-types';

describe('fishing gis point dedupe', () => {
  test('prefers NH Fish & Game over duplicate VT when collocated in same state only', () => {
    const base = { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [-72.5, 44.05] } };
    const vt: GeoJSON.Feature<GeoJSON.Point, FishingGisProperties> = {
      ...base,
      properties: {
        kind: 'fishing_access',
        name: 'VT',
        source: 'vt',
        state: 'VT',
        href: '',
        objectId: '1',
      },
    };
    const nh: GeoJSON.Feature<GeoJSON.Point, FishingGisProperties> = {
      ...base,
      geometry: { type: 'Point', coordinates: [-71.5, 44.05] },
      properties: {
        kind: 'fishing_access',
        name: 'NH',
        source: 'nh',
        state: 'NH',
        href: '',
        objectId: '2',
      },
    };
    const out = dedupeFishingPointFeatures([vt, nh]);
    assert.equal(out.length, 2);
  });
});