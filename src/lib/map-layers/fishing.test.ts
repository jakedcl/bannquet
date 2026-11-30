import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FISHING_LEGEND_ENTRIES, FISHING_PLACE_LAYER_IDS } from './fishing-meta';

describe('fishing map layer', () => {
  test('place layer ids are namespaced', () => {
    assert.equal(FISHING_PLACE_LAYER_IDS.size, 4);
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-river'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-lake'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-stocking'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-parking'));
  });

  test('legend lists dot types and depth', () => {
    assert.equal(FISHING_LEGEND_ENTRIES.length, 5);
    assert.equal(FISHING_LEGEND_ENTRIES.find((e) => e.id === 'depth')?.label, 'Lake & coastal depth');
    assert.equal(FISHING_LEGEND_ENTRIES.find((e) => e.id === 'parking')?.label, 'Fishing parking');
  });
});