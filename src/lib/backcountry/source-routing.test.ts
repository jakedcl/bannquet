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

  test('does not bundle crew pins into the viewport fetch', () => {
    assert.ok(backcountrySourcesForBbox(FRANCONIA_TEST_BBOX).includes('nh'));
    assert.deepEqual(backcountrySourcesForBbox('-80,40,-60,45'), []);
  });

  test('includes CT and PA DCNR only in overlapping states', () => {
    assert.ok(backcountrySourcesForBbox('-73.45,41.55,-73.10,41.85').includes('ct'));
    assert.ok(!backcountrySourcesForBbox(FRANCONIA_TEST_BBOX).includes('ct'));
    assert.ok(backcountrySourcesForBbox('-77.55,41.35,-77.05,41.75').includes('pa-dcnr'));
    assert.ok(!backcountrySourcesForBbox('-74.25,44.05,-73.75,44.35').includes('pa-dcnr'));
  });

  test('includes VT and pad-us only in overlapping viewports', () => {
    const greens = backcountrySourcesForBbox('-73.05,44.05,-72.75,44.45');
    assert.ok(greens.includes('vt'));
    assert.ok(greens.includes('at'));
    const adk = backcountrySourcesForBbox('-74.25,44.05,-73.75,44.35');
    assert.ok(adk.includes('ny-dec'));
    assert.ok(adk.includes('pad-us'));
    assert.ok(!adk.includes('vt'));
  });
});