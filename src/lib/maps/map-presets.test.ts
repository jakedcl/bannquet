import assert from 'node:assert/strict';
import test from 'node:test';
import {
  MAP_PRESET_IDS,
  mapPresetHref,
  mapPresetLabel,
  mapPresetToMapType,
  presetDefaultCheckedIds,
  unifiedLegendValidIds,
} from '@/lib/maps/map-presets';
import { mapPresetLayerIds } from '@/lib/maps/map-scene/deep-link';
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
test('every preset link turns on real layers of its own', () => {
  const valid = unifiedLegendValidIds();
  for (const preset of MAP_PRESET_IDS) {
    const ids = mapPresetLayerIds(preset);
    assert.ok(ids.size > 0, preset);
    for (const id of ids) assert.ok(valid.has(id), `${preset}: ${id}`);
  }
  assert.ok(mapPresetLayerIds('community').has('photos'));
  assert.ok(mapPresetLayerIds('weather').has('station:summit'));
  assert.equal(mapPresetLayerIds('weather').has('lake'), false);
});
