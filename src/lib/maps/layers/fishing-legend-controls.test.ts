import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  defaultFishingLegendEnabled,
  fishingLegendToggles,
  toggleFishingLegend,
  FISHING_LEGEND_UI_ENTRIES,
} from './fishing-legend-controls';

describe('fishing legend controls', () => {
  test('default keeps heavy groups off', () => {
    const enabled = defaultFishingLegendEnabled();
    assert.ok(enabled.has('group:conditions'));
    assert.ok(enabled.has('river'));
    assert.ok(!enabled.has('group:stocking'));
    assert.ok(!enabled.has('stocked_stream'));
  });

  test('group toggle switches child rows', () => {
    const enabled = toggleFishingLegend(defaultFishingLegendEnabled(), 'group:trout');
    assert.ok(enabled.has('group:trout'));
    assert.ok(enabled.has('trout_stream'));
    const toggles = fishingLegendToggles({}, enabled);
    const trout = toggles.find((group) => group.group === 'trout');
    assert.ok(trout?.toggles.some((row) => row.id === 'trout_stream' && row.enabled));
  });

  test('trimmed legend leaves noise entry out of the menu', () => {
    assert.equal(FISHING_LEGEND_UI_ENTRIES.some((entry) => entry.id === 'stocking'), false);
  });
});