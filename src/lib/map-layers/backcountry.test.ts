import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { BACKCOUNTRY_INTERACTIVE_LAYER_IDS, BACKCOUNTRY_LEGEND_ENTRIES, BACKCOUNTRY_LAYER_IDS } from './backcountry-meta';

describe('backcountry map layer meta', () => {
  test('layer ids are namespaced', () => {
    assert.ok(BACKCOUNTRY_LAYER_IDS.has('bannquet-backcountry-trail'));
    assert.ok(BACKCOUNTRY_LAYER_IDS.has('bannquet-backcountry-shelter'));
    assert.ok(BACKCOUNTRY_LAYER_IDS.has('bannquet-backcountry-at-trail'));
    assert.ok(BACKCOUNTRY_LAYER_IDS.has('bannquet-backcountry-public-land'));
    assert.ok(BACKCOUNTRY_LAYER_IDS.has('bannquet-backcountry-hut'));
    assert.equal(BACKCOUNTRY_INTERACTIVE_LAYER_IDS.length, 10);
  });

  test('legend lists each kind', () => {
    assert.equal(BACKCOUNTRY_LEGEND_ENTRIES.length, 10);
    assert.equal(BACKCOUNTRY_LEGEND_ENTRIES.find((e) => e.id === 'at_trail')?.label, 'Appalachian Trail');
  });
});