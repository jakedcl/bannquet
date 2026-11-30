import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FISHING_PLACE_LAYER_IDS } from './fishing';

describe('fishing map layer', () => {
  test('place layer ids are namespaced', () => {
    assert.equal(FISHING_PLACE_LAYER_IDS.size, 3);
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-river'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-lake'));
    assert.ok(FISHING_PLACE_LAYER_IDS.has('bannquet-fishing-stocking'));
  });
});