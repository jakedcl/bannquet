import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { backcountrySourcesForBbox } from './source-routing';
import { FRANCONIA_TEST_BBOX } from './at';

describe('backcountry source routing', () => {
  test('skips NY DEC outside New York', () => {
    const sources = backcountrySourcesForBbox(FRANCONIA_TEST_BBOX);
    assert.ok(sources.includes('nh'));
    assert.ok(!sources.includes('ny-dec'));
  });

  test('includes NY DEC inside Adirondacks', () => {
    const sources = backcountrySourcesForBbox('-74.25,44.05,-73.75,44.35');
    assert.ok(sources.includes('ny-dec'));
    assert.ok(!sources.includes('nh'));
  });

  test('includes MA DCR inside Massachusetts, not outside', () => {
    assert.ok(backcountrySourcesForBbox('-73.35,42.48,-73.05,42.62').includes('ma'));
    assert.ok(!backcountrySourcesForBbox(FRANCONIA_TEST_BBOX).includes('ma'));
  });
});