import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FISHING_BATTENKILL_TEST_BBOX, FISHING_WHITE_MOUNTAINS_TEST_BBOX } from './fishing-gis-types';
import { fishingSourcesForBbox } from './fishing-source-routing';

describe('fishing source routing', () => {
  test('includes VT and not NH on Battenkill', () => {
    const sources = fishingSourcesForBbox(FISHING_BATTENKILL_TEST_BBOX);
    assert.ok(sources.includes('vt'));
    assert.ok(!sources.includes('nh'));
  });

  test('includes NH on White Mountains', () => {
    const sources = fishingSourcesForBbox(FISHING_WHITE_MOUNTAINS_TEST_BBOX);
    assert.ok(sources.includes('nh'));
    assert.ok(!sources.includes('vt'));
  });
});