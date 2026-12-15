import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAP_PRESET_IDS,
  mapPresetHref,
  mapPresetLabel,
  mapPresetToMapType,
  presetDefaultCheckedIds,
} from '@/lib/maps/map-presets';
import { mapLayerRegistryLegendRowIds } from '@/lib/maps/registry';

test('map presets cover the four old maps', () => {
  assert.deepEqual(MAP_PRESET_IDS, ['hike', 'fish', 'weather', 'community']);
  assert.equal(mapPresetToMapType('hike'), 'backcountry');
  assert.equal(mapPresetLabel('fish'), 'Fish');
  assert.equal(mapPresetHref('weather'), '/map?preset=weather');
});

test('preset defaults are registered legend rows for that map', () => {
  for (const preset of MAP_PRESET_IDS) {
    const mapId = mapPresetToMapType(preset);
    const registry = new Set(mapLayerRegistryLegendRowIds(mapId));
    for (const id of presetDefaultCheckedIds(preset)) {
      assert.ok(registry.has(id), `${preset} default id missing from ${mapId} registry: ${id}`);
    }
  }
});