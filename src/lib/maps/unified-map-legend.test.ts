import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { emptyFilters, type ExploreFilters } from '@/lib/maps/map-explore';
import { groupMapLegendRows } from '@/lib/maps/map-legend';
import { defaultBackcountryLegendEnabled } from '@/lib/maps/layers/backcountry-legend-controls';
import { defaultFishingLegendEnabled } from '@/lib/maps/layers/fishing-legend-controls';
import { weatherControlsFromSavedIds } from '@/lib/maps/objects/weather-controls';
import {
  buildUnifiedMapLegendRows,
  UNIFIED_MAP_LEGEND_GROUP_SPECS,
} from '@/lib/maps/unified-map-legend';
import { splitLegendRowsByMore } from '@/lib/maps/map-legend-more';

describe('unified map legend', () => {
  test('Get on the water stays in the Water group (not Fish registry row id)', () => {
    const rows = buildUnifiedMapLegendRows({
      checked: new Set(['access']),
      backcountryCounts: {},
      backcountryEnabled: defaultBackcountryLegendEnabled(),
      fishingCounts: { access: 3 },
      fishingEnabled: defaultFishingLegendEnabled(),
      weatherObjects: [],
      weatherControls: weatherControlsFromSavedIds([]),
      weatherLoading: new Set(),
      communityObjects: [],
      communityFilters: emptyFilters satisfies ExploreFilters,
    });

    const access = rows.find((row) => row.id === 'access');
    assert.equal(access?.label, 'Get on the water');
    assert.equal(access?.group, 'Water');

    const { main } = splitLegendRowsByMore(rows);
    const sections = groupMapLegendRows(main, UNIFIED_MAP_LEGEND_GROUP_SPECS);
    assert.ok(
      sections.some((section) => section.id === 'Water' && section.rows.some((row) => row.id === 'access')),
      'expected a Water section containing the access row',
    );
  });
});