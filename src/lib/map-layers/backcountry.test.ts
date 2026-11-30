import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { BACKCOUNTRY_INTERACTIVE_LAYER_IDS, BACKCOUNTRY_LEGEND_ENTRIES, BACKCOUNTRY_LAYER_IDS } from './backcountry-meta';

describe('backcountry map layer meta', () => {
  test('layer ids are namespaced', () => {
    assert.ok(BACKCOUNTRY_LAYER_IDS.has('bannquet-backcountry-trail'));
    assert.ok(BACKCOUNTRY_LAYER_IDS.has('bannquet-backcountry-shelter'));
    assert.equal(BACKCOUNTRY_INTERACTIVE_LAYER_IDS.length, 8);
  });

  test('legend lists each kind', () => {
    assert.equal(BACKCOUNTRY_LEGEND_ENTRIES.length, 6);
    assert.equal(BACKCOUNTRY_LEGEND_ENTRIES.find((e) => e.id === 'trail')?.label, 'Hiking trail');
  });
});