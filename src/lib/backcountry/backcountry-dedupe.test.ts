import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  backcountryDedupeKindsMatch,
  communityPointsOnOwnLayer,
  dedupeBackcountryPointFeatures,
  distanceMeters,
  mergeBackcountryLoads,
} from './backcountry-merge';

describe('backcountry point dedupe', () => {
  test('access kinds match for parking and trailhead', () => {
    assert.ok(backcountryDedupeKindsMatch('parking', 'trailhead'));
    assert.ok(!backcountryDedupeKindsMatch('shelter', 'parking'));
  });

  test('keeps state record over USFS when within threshold', () => {
    const base = { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [-71.5, 44.2] } };
    const usfs = {
      ...base,
      properties: { kind: 'parking', source: 'usfs', name: 'USFS lot', state: 'NH', href: '', objectId: '1' },
    };
    const nh = {
      ...base,
      properties: { kind: 'trailhead', source: 'nh', name: 'Trailhead', state: 'NH', href: '', objectId: '2' },
    };
    const out = dedupeBackcountryPointFeatures([usfs, nh]);
    assert.equal(out.length, 1);
    assert.equal(out[0]?.properties?.source, 'nh');
  });

  test('keeps AT shelter over USFS', () => {
    const base = { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [-72.6, 44.0] } };
    const usfs = {
      ...base,
      properties: { kind: 'shelter', source: 'usfs', name: 'Site', state: 'NH', href: '', objectId: '1' },
    };
    const at = {
      ...base,
      properties: { kind: 'shelter', source: 'at', name: 'Shelter', state: 'NH', href: '', objectId: '2' },
    };
    const out = dedupeBackcountryPointFeatures([usfs, at]);
    assert.equal(out.length, 1);
    assert.equal(out[0]?.properties?.source, 'at');
  });

  test('keeps official feature but copies member attribution from community pin', () => {
    const base = { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [-73.5, 44.2] } };
    const community = {
      ...base,
      properties: {
        kind: 'trailhead',
        source: 'community',
        name: 'Crew trailhead',
        state: 'NY',
        href: '/pins/abc',
        objectId: 'abc',
        communityPinId: 'abc',
        communityWho: 'Jake',
      },
    };
    const nh = {
      ...base,
      properties: { kind: 'trailhead', source: 'nh', name: 'Official lot', state: 'NY', href: '', objectId: '2' },
    };
    const out = dedupeBackcountryPointFeatures([community, nh]);
    assert.equal(out.length, 1);
    assert.equal(out[0]?.properties?.source, 'nh');
    assert.equal(out[0]?.properties?.communityWho, 'Jake');
    assert.equal(out[0]?.properties?.communityPinId, 'abc');
  });

  test('keeps NH over AT at same site', () => {
    const base = { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [-72.6, 44.0] } };
    const at = {
      ...base,
      properties: { kind: 'shelter', source: 'at', name: 'AT', state: 'NH', href: '', objectId: '1' },
    };
    const nh = {
      ...base,
      properties: { kind: 'shelter', source: 'nh', name: 'Lean-to', state: 'NH', href: '', objectId: '2' },
    };
    const out = dedupeBackcountryPointFeatures([at, nh]);
    assert.equal(out.length, 1);
    assert.equal(out[0]?.properties?.source, 'nh');
  });

  test('distance helper is under 50m for tiny offsets', () => {
    const d = distanceMeters([-71.5, 44.2], [-71.5003, 44.2]);
    assert.ok(d < 50);
  });

  test('hides crew pins on the community layer when an official point shares the site', () => {
    const base = { type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [-72.6, 44.0] } };
    const community = {
      ...base,
      properties: { kind: 'campsite', source: 'community', name: 'Crew camp', objectId: 'c1' },
    };
    const nh = {
      ...base,
      properties: { kind: 'campsite', source: 'nh', name: 'DEC camp', objectId: 'n1' },
    };
    const visible = communityPointsOnOwnLayer([community], [nh]);
    assert.equal(visible.length, 0);
    const far = communityPointsOnOwnLayer([community], [{
      ...nh,
      geometry: { type: 'Point', coordinates: [-73, 45] },
    }]);
    assert.equal(far.length, 1);
  });
});

describe('mergeBackcountryLoads', () => {
  test('drops USFS NH trails when nh trails exist', () => {
    const trail = (source: string, state: string) => ({
      type: 'Feature' as const,
      geometry: { type: 'LineString' as const, coordinates: [[-71, 44], [-71.1, 44.1]] },
      properties: {
        kind: 'trail' as const,
        source,
        state,
        name: 'T',
        href: '',
        objectId: source,
      },
    });
    const split = mergeBackcountryLoads([
      {
        source: 'nh',
        body: { type: 'FeatureCollection', features: [trail('nh', 'NH')], counts: { trail: 1 } },
      },
      {
        source: 'usfs',
        body: { type: 'FeatureCollection', features: [trail('usfs', 'NH')], counts: { trail: 1 } },
      },
    ]);
    assert.equal(split.trails.length, 1);
    assert.equal(split.trails[0]?.properties?.source, 'nh');
  });
});