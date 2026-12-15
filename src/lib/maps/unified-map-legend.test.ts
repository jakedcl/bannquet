import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { emptyFilters } from '@/lib/maps/map-explore';
import { defaultBackcountryLegendEnabled } from '@/lib/maps/layers/backcountry-legend-controls';
import { weatherControlsFromSavedIds } from '@/lib/maps/objects/weather-controls';
import {
  buildUnifiedMapLegendTopics,
  defaultUnifiedCheckedIds,
  toggleUnifiedLegendRow,
  unifiedLegendRowSelectionKind,
} from '@/lib/maps/unified-map-legend';
import {
  migrateUnifiedLegendCheckedIds,
  unifiedRouteActivityId,
} from '@/lib/maps/unified-map-legend-migrate';
import { UNIFIED_CAMPING_ROW_ID, UNIFIED_RIVER_GAUGES_ROW_ID } from '@/lib/maps/unified-map-legend-rows';

describe('unified map legend', () => {
  test('collapsed Fish rows use approved grouping labels', () => {
    const topics = buildUnifiedMapLegendTopics({
      checked: new Set(['boat_launch']),
      backcountryCounts: {},
      backcountryEnabled: defaultBackcountryLegendEnabled(),
      fishingCounts: { boat_launch: 2, access: 2 },
      weatherObjects: [],
      weatherControls: weatherControlsFromSavedIds([]),
      weatherLoading: new Set(),
      communityObjects: [],
      communityFilters: emptyFilters,
    });

    const fish = topics.find((topic) => topic.id === 'Fish');
    assert.ok(fish, 'expected Fish topic');
    assert.deepEqual(
      fish.rows.map((r) => r.label),
      [
        'Water access',
        'Stocked',
        'Lakes',
        'Trout water',
        'Rules',
        'River gauges',
        'Tides & harbors',
        'Ocean',
        'Lake & coastal depth',
      ],
    );
    assert.equal(fish.rows[0]?.id, 'access');
    assert.equal(fish.rows[0]?.checked, true);
  });

  test('topic order is Backcountry, Fish, Weather, Community', () => {
    const topics = buildUnifiedMapLegendTopics({
      checked: defaultUnifiedCheckedIds(),
      backcountryCounts: { trails: 1 },
      backcountryEnabled: defaultBackcountryLegendEnabled(),
      fishingCounts: { river: 1, access: 1 },
      weatherObjects: [],
      weatherControls: weatherControlsFromSavedIds(['alerts']),
      weatherLoading: new Set(),
      communityObjects: [],
      communityFilters: emptyFilters,
    });
    assert.deepEqual(
      topics.map((topic) => topic.id),
      ['Backcountry', 'Fish', 'Weather', 'Community'].filter((id) => topics.some((t) => t.id === id)),
    );
  });

  test('migrates bundled fishing rows to catalog entry ids', () => {
    const migrated = migrateUnifiedLegendCheckedIds(['access', 'trout']);
    assert.ok(migrated.has('boat_launch'));
    assert.ok(migrated.has('trout_stream'));
    assert.equal(migrated.has('access'), false);
  });

  test('migrates route-group to per-activity ids', () => {
    const migrated = migrateUnifiedLegendCheckedIds(['route-group:foot']);
    assert.ok(migrated.has(unifiedRouteActivityId('hike')));
    assert.ok(migrated.has(unifiedRouteActivityId('walk')));
  });

  test('weather area and background rows use radio selection', () => {
    assert.equal(unifiedLegendRowSelectionKind('places'), 'checkbox');
    assert.equal(unifiedLegendRowSelectionKind('alerts'), 'radio');
    assert.equal(unifiedLegendRowSelectionKind('imagery:radar'), 'radio');
    assert.equal(unifiedLegendRowSelectionKind('imagery:satellite'), 'radio');
  });

  test('camping row toggles all camp kinds together', () => {
    const on = toggleUnifiedLegendRow(new Set(), UNIFIED_CAMPING_ROW_ID);
    assert.ok(on.has('shelter'));
    assert.ok(on.has('hut'));
    assert.ok(on.has('campsite'));
    const off = toggleUnifiedLegendRow(on, UNIFIED_CAMPING_ROW_ID);
    assert.equal(off.has('shelter'), false);
  });

  test('river gauges row toggles river and usgs_flow', () => {
    const on = toggleUnifiedLegendRow(new Set(), UNIFIED_RIVER_GAUGES_ROW_ID);
    assert.ok(on.has('river'));
    assert.ok(on.has('usgs_flow'));
  });
});