import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FISHING_BATTENKILL_TEST_BBOX, FISHING_GIS_SOURCES, FISHING_WHITE_MOUNTAINS_TEST_BBOX } from './fishing-gis-types';
import { degradedFishingLoad, getFishingSource } from './fishing-source-registry';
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
describe('fishing source registry', () => {
  test('border viewport on the Connecticut River asks for both states', () => {
    const sources = fishingSourcesForBbox('-72.6,43.0,-72.3,43.3');
    assert.ok(sources.includes('vt') && sources.includes('nh'));
  });

  test('new state envelopes do not add fishing sources before their loaders exist', () => {
    assert.deepEqual(fishingSourcesForBbox('-80.40,40.30,-80.10,40.60'), []);
  });

  test('unknown source id is not in the registry; known ones are', () => {
    assert.equal(getFishingSource('zz'), null);
    for (const id of FISHING_GIS_SOURCES) assert.equal(getFishingSource(id)?.id, id);
  });

  test('a state host throwing becomes a degraded empty result', () => {
    const degraded = degradedFishingLoad(new Error('boom'));
    assert.equal(degraded.degraded, true);
    assert.equal(degraded.features.length, 0);
  });
});
