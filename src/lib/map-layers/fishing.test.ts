import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FISHING_INTERACTIVE_LAYER_IDS, FISHING_LEGEND_ENTRIES, FISHING_PLACE_LAYER_IDS } from './fishing-meta';

describe('fishing map layer', () => {
  test('place layer ids are namespaced', () => {
    assert.equal(FISHING_PLACE_LAYER_IDS.size, 9);
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-river'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-trout-stream'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-boat-launch'));
    assert.equal(FISHING_INTERACTIVE_LAYER_IDS.length, 9);
  });

  test('legend lists NYSDEC layers and depth', () => {
    assert.equal(FISHING_LEGEND_ENTRIES.length, 10);
    assert.equal(FISHING_LEGEND_ENTRIES.find((e) => e.id === 'trout_stream')?.label, 'Trout stream');
    assert.equal(FISHING_LEGEND_ENTRIES.find((e) => e.id === 'depth')?.label, 'Lake & coastal depth');
  });
});