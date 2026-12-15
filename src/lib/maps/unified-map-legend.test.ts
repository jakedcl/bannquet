import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { emptyFilters } from '@/lib/maps/map-explore';
import { defaultBackcountryLegendEnabled } from '@/lib/maps/layers/backcountry-legend-controls';
import { weatherControlsFromSavedIds } from '@/lib/maps/objects/weather-controls';
import {
  buildUnifiedMapLegendTopics,
  defaultUnifiedCheckedIds,
  unifiedLegendRowSelectionKind,
} from '@/lib/maps/unified-map-legend';
import { communityLegendTotalCounts } from '@/lib/maps/unified-map-legend-totals';
import {
  migrateUnifiedLegendCheckedIds,
  unifiedRouteActivityId,
} from '@/lib/maps/unified-map-legend-migrate';
import { UNIFIED_LEGEND_TYPE_LABELS } from '@/lib/maps/unified-map-legend-layout';

describe('unified map legend', () => {
  test('Water access is under Fish pins, not a Water group', () => {
    const topics = buildUnifiedMapLegendTopics({
      checked: new Set(['boat_launch']),
      backcountryCounts: {},
      backcountryEnabled: defaultBackcountryLegendEnabled(),
      fishingCounts: { boat_launch: 2 },
      weatherObjects: [],
      weatherControls: weatherControlsFromSavedIds([]),
      weatherLoading: new Set(),
      communityObjects: [],
      communityFilters: emptyFilters,
    });

    const fish = topics.find((topic) => topic.id === 'Fish');
    assert.ok(fish, 'expected Fish topic');
    const pins = fish.types.find((type) => type.id === 'pin');
    const row = pins?.rows.find((r) => r.id === 'boat_launch');
    assert.equal(row?.label, 'Water access');
  });

  test('topic order is Backcountry, Fish, Weather, Community', () => {
    const topics = buildUnifiedMapLegendTopics({
      checked: defaultUnifiedCheckedIds(),
      backcountryCounts: { trails: 1 },
      backcountryEnabled: defaultBackcountryLegendEnabled(),
      fishingCounts: { river: 1 },
      weatherObjects: [],
      weatherControls: weatherControlsFromSavedIds(['alerts']),
      weatherLoading: new Set(),
      communityObjects: [],
      communityFilters: emptyFilters,
    });
    assert.deepEqual(
      topics.map((topic) => topic.id),
      topics.map((topic) => topic.id).filter((id) => ['Backcountry', 'Fish', 'Weather', 'Community'].includes(id)),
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
  });

  test('types include pins, lines, overlays, background pictures labels', () => {
    assert.match(UNIFIED_LEGEND_TYPE_LABELS.pin, /Pins/);
    assert.match(UNIFIED_LEGEND_TYPE_LABELS.line, /Lines/);
    assert.match(UNIFIED_LEGEND_TYPE_LABELS.overlay, /Overlays/);
    assert.match(UNIFIED_LEGEND_TYPE_LABELS.background, /Background pictures/);
  });
});