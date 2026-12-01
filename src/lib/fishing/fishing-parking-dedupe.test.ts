import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { FishingGisProperties } from './fishing-gis-types';
import { mergeFishingParkingFeatures } from './fishing-parking-dedupe';
import type { ParkingArea } from './pfr';

describe('fishing parking dedupe', () => {
  test('drops Socrata parking when DEC point is co-located', () => {
    const dec: GeoJSON.Feature<GeoJSON.Point, FishingGisProperties>[] = [{
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [-74.0, 44.2] },
      properties: {
        kind: 'dec_parking',
        name: 'Ausable parking',
        source: 'ny-dec',
        state: 'NY',
        href: 'https://www.dec.ny.gov/outdoor/fishing.html',
        objectId: '1',
        water: 'West Branch Ausable',
      },
    }];
    const socrata: ParkingArea[] = [{
      id: 's1',
      water: 'West Branch Ausable River',
      town: 'Keene',
      county: 'Essex',
      road: null,
      parkingNumber: '1',
      stocked: null,
      troutPresent: null,
      lat: 44.2,
      lon: -74.0,
      mapHref: null,
      rulesHref: null,
    }];
    const merged = mergeFishingParkingFeatures(socrata, dec);
    assert.equal(merged.length, 1);
    assert.equal(merged[0]?.properties.source, 'ny-dec');
  });
});