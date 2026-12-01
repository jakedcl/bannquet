import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { distanceMeters } from '@/lib/backcountry/backcountry-merge';
import type { FishingGisProperties } from './fishing-gis-types';
import { dedupeNhAccess } from './nh-fishing';

type F = GeoJSON.Feature<GeoJSON.Point, FishingGisProperties>;

function site(prefix: 'nhf' | 'nhg', name: string, water: string, lon: number, lat: number, id: string): F {
  return {
    type: 'Feature',
    id: `${prefix}-fishing_access-${id}`,
    geometry: { type: 'Point', coordinates: [lon, lat] },
    properties: { kind: 'fishing_access', name, water, source: 'nh', state: 'NH', href: '', objectId: id },
  };
}

const names = (features: GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[]) => features.map((f) => f.properties.name).sort();

describe('dedupeNhAccess', () => {
  test('Gorham Hydroelectric Station: coincident and 212 m twin collapse to the NHFG dot', () => {
    const fgSite = site('nhf', 'Gorham Boat Access', 'Androscoggin River', -71.1700, 44.3900, '1');
    const other = site('nhf', 'Moose Brook Access', 'Moose Brook', -71.2000, 44.4000, '2');
    const g0 = site('nhg', 'Gorham Hydroelectric Station', 'Androscoggin River', -71.1700, 44.3900, '10');
    const g212 = site('nhg', 'Gorham Hydroelectric Station', 'Androscoggin River', -71.1700 + 0.002667, 44.3900, '11');
    const gap = distanceMeters(g0.geometry.coordinates as [number, number], g212.geometry.coordinates as [number, number]);
    assert.ok(gap > 200 && gap < 225, `fixture gap ${gap}`);
    const out = dedupeNhAccess([fgSite, other], [g0, g212]);
    assert.deepEqual(names(out), ['Gorham Boat Access', 'Moose Brook Access']);
  });

  test('two GRANIT twins with no NHFG neighbour keep exactly one', () => {
    const a = site('nhg', 'Gorham Hydroelectric Station', 'Androscoggin River', -71.17, 44.39, '10');
    const b = site('nhg', 'Gorham Hydroelectric Station', 'Androscoggin River', -71.17 + 0.002667, 44.39, '11');
    assert.equal(dedupeNhAccess([], [a, b]).length, 1);
  });

  test('Cocheco River Paddle Launch: same name 86 m apart collapses, NHFG wins', () => {
    const fgSite = site('nhf', 'Cocheco River Paddle Launch', 'Cocheco River', -70.9800, 43.3000, '1');
    const g = site('nhg', 'cocheco river  paddle launch', 'Cocheco River', -70.9800 + 0.001062, 43.3000, '2');
    const gap = distanceMeters(fgSite.geometry.coordinates as [number, number], g.geometry.coordinates as [number, number]);
    assert.ok(gap > 80 && gap < 92, `fixture gap ${gap}`);
    const out = dedupeNhAccess([fgSite], [g]);
    assert.equal(out.length, 1);
    assert.equal(out[0]!.id, 'nhf-fishing_access-1');
  });

  test('Ellacoya Beach vs Boat Access: different names 274 m apart stay separate', () => {
    const beach = site('nhf', 'Ellacoya State Park Beach', 'Lake Winnipesaukee', -71.2800, 43.5600, '1');
    const boat = site('nhg', 'Ellacoya State Park Boat Access', 'Lake Winnipesaukee', -71.2800 + 0.003462, 43.5600, '2');
    const gap = distanceMeters(beach.geometry.coordinates as [number, number], boat.geometry.coordinates as [number, number]);
    assert.ok(gap > 265 && gap < 285, `fixture gap ${gap}`);
    assert.equal(dedupeNhAccess([beach], [boat]).length, 2);
  });

  test('same name 393 m apart (state-park scale) stays separate', () => {
    const a = site('nhf', 'Pawtuckaway State Park', 'Pawtuckaway Lake', -71.1800, 43.0800, '1');
    const b = site('nhg', 'Pawtuckaway State Park', 'Pawtuckaway Lake', -71.1800 + 0.004826, 43.0800, '2');
    const gap = distanceMeters(a.geometry.coordinates as [number, number], b.geometry.coordinates as [number, number]);
    assert.ok(gap > 380 && gap < 405, `fixture gap ${gap}`);
    assert.equal(dedupeNhAccess([a], [b]).length, 2);
  });

  test('any-name 45 m rule still drops a GRANIT point on top of an NHFG point', () => {
    const a = site('nhf', 'Town Landing', 'Lake A', -71.5, 43.5, '1');
    const b = site('nhg', 'Boat Ramp', 'Lake A', -71.5 + 0.0003, 43.5, '2');
    assert.equal(dedupeNhAccess([a], [b]).length, 1);
  });

  test('same name but different water bodies are not merged', () => {
    const a = site('nhf', 'Boat Landing', 'Lake A', -71.5, 43.5, '1');
    const b = site('nhg', 'Boat Landing', 'Lake B', -71.5 + 0.002, 43.5, '2');
    assert.equal(dedupeNhAccess([a], [b]).length, 2);
  });
});
