import test from 'node:test';
import assert from 'node:assert/strict';
import { mapLayerRegistryLegendRowIds } from '@/lib/maps/registry/index';
import { mapLegendGlyphForRow } from '@/lib/maps/map-legend-icon';

const MAPS = ['backcountry', 'fishing', 'weather', 'community'] as const;

const SKIP_IDS = new Set(['pins']);

test('every registry legend row has an approved icon (except pins)', () => {
  for (const mapId of MAPS) {
    for (const id of mapLayerRegistryLegendRowIds(mapId)) {
      if (SKIP_IDS.has(id) || id.startsWith('pin:')) continue;
      assert.ok(mapLegendGlyphForRow(id), `missing legend icon for ${mapId}:${id}`);
    }
  }
});