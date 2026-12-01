import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FISHING_BATTENKILL_TEST_BBOX, FISHING_BERKSHIRES_TEST_BBOX, FISHING_GIS_SOURCES, FISHING_WHITE_MOUNTAINS_TEST_BBOX } from './fishing-gis-types';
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

describe('New York box and Massachusetts routing', () => {
  const ny = (bbox: string) => fishingSourcesForBbox(bbox).includes('ny-dec');

  test('New York is requested where it really is', () => {
    assert.ok(ny('-74.05,44.15,-73.65,44.45'), 'Ausable');
    assert.ok(ny('-75.05,41.85,-74.0,42.25'), 'Catskills');
    assert.ok(ny('-74.0,41.4,-73.9,41.6'), 'Hudson Valley at Beacon');
    assert.ok(ny('-74.1,40.6,-73.8,40.8'), 'New York City');
    assert.ok(ny('-72.2,40.95,-71.9,41.1'), 'Montauk');
    assert.ok(ny('-79.1,42.8,-78.7,43.0'), 'Buffalo');
  });

  test('New York is not requested in neighbouring states', () => {
    assert.ok(!ny('-75.30,40.95,-74.90,41.30'), 'Poconos, PA');
    assert.ok(!ny('-75.15,40.70,-74.65,41.15'), 'north Jersey');
    assert.ok(!ny('-74.20,39.90,-73.90,40.20'), 'Sandy Hook, NJ');
    assert.ok(!ny('-73.20,41.55,-72.70,41.95'), 'Farmington, CT');
    assert.ok(!ny(FISHING_BERKSHIRES_TEST_BBOX), 'Berkshires, MA');
    assert.ok(!ny('-80.40,40.30,-80.10,40.60'), 'Pittsburgh');
  });

  test('Massachusetts is requested in the Berkshires and on Cape Cod only', () => {
    assert.deepEqual(fishingSourcesForBbox(FISHING_BERKSHIRES_TEST_BBOX), ['ma']);
    assert.ok(fishingSourcesForBbox('-70.7,41.5,-69.9,41.95').includes('ma'));
    assert.ok(!fishingSourcesForBbox('-74.05,44.15,-73.65,44.45').includes('ma'));
  });

  test('the Taconic border asks for both New York and Massachusetts', () => {
    const sources = fishingSourcesForBbox('-73.7,42.2,-73.3,42.5');
    assert.ok(sources.includes('ny-dec') && sources.includes('ma'));
  });

  test('Massachusetts covers Cape Cod, the islands and the south coast', () => {
    const ma = (bbox: string) => fishingSourcesForBbox(bbox).includes('ma');
    assert.ok(ma('-70.5,41.55,-70.0,41.8'), 'Cape Cod');
    assert.ok(ma('-70.7,41.3,-70.4,41.5'), "Martha's Vineyard");
    assert.ok(ma('-70.2,41.2,-69.9,41.35'), 'Nantucket');
    assert.ok(ma('-71.2,41.55,-70.8,41.75'), 'Buzzards Bay');
    assert.ok(ma('-71.2,42.2,-70.9,42.45'), 'Boston');
  });

  test('Massachusetts is not requested in Connecticut or Rhode Island', () => {
    const ma = (bbox: string) => fishingSourcesForBbox(bbox).includes('ma');
    assert.ok(!ma('-72.8,41.6,-72.6,41.8'), 'Hartford, CT');
    assert.ok(!ma('-71.7,41.3,-71.5,41.5'), 'south Rhode Island');
    assert.ok(!ma('-73.2,41.55,-72.7,41.95'), 'Farmington, CT');
  });
});
