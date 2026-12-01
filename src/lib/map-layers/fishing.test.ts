import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FISHING_INTERACTIVE_LAYER_IDS, FISHING_LEGEND_ENTRIES, FISHING_PLACE_LAYER_IDS } from './fishing-meta';

describe('fishing map layer', () => {
  test('place layer ids are namespaced', () => {
    assert.ok(FISHING_PLACE_LAYER_IDS.size >= 14);
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-river'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-trout-stream'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-fishing-access'));
    assert.ok(FISHING_INTERACTIVE_LAYER_IDS.length >= 10);
  });

  test('legend lists multi-state GIS layers and depth', () => {
    assert.equal(FISHING_LEGEND_ENTRIES.length, 16);
    assert.equal(FISHING_LEGEND_ENTRIES.find((e) => e.id === 'trout_stream')?.label, 'Trout stream (NY)');
    assert.equal(FISHING_LEGEND_ENTRIES.find((e) => e.id === 'depth')?.label, 'Lake & coastal depth');
  });
});