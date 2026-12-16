import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { emptyFilters } from '@/lib/maps/map-explore';
import type { MapObject } from '@/lib/maps/objects/types';
import { defaultBackcountryLegendEnabled } from '@/lib/maps/layers/backcountry-legend-controls';
import { weatherControlsFromSavedIds } from '@/lib/maps/objects/weather-controls';
import {
  buildUnifiedMapLegendMoreRows,
  buildUnifiedMapLegendTopics,
  defaultUnifiedCheckedIds,
  deriveMapStatesFromUnifiedChecked,
  toggleUnifiedLegendRow,
  unifiedDynamicCommunityLegendIds,
  unifiedLegendRowSelectionKind,
} from '@/lib/maps/unified-map-legend';
import { visibleItems, exploreData } from '@/lib/maps/map-explore';
import type { MapFeatureCollection } from '@/lib/posts';
import { ACTIVITIES } from '@/lib/activities';
import {
  migrateUnifiedLegendCheckedIds,
  unifiedRouteActivityId,
} from '@/lib/maps/unified-map-legend-migrate';
import { UNIFIED_CAMPING_ROW_ID, UNIFIED_RIVER_GAUGES_ROW_ID } from '@/lib/maps/unified-map-legend-rows';

const legendLayoutFixture = {
  backcountryCounts: {} as Readonly<Record<string, number>>,
  backcountryEnabled: defaultBackcountryLegendEnabled(),
  fishingCounts: {} as Readonly<Record<string, number>>,
  weatherObjects: [] as MapObject[],
  weatherControls: weatherControlsFromSavedIds([]),
  weatherLoading: new Set<string>(),
  communityObjects: [] as MapObject[],
  communityFilters: emptyFilters,
};

describe('unified map legend', () => {
  test('primary Fish rows stay visible; extras live under More', () => {
    const input = {
      ...legendLayoutFixture,
      checked: new Set(['boat_launch']),
      fishingCounts: { boat_launch: 2, access: 2 },
    };
    const topics = buildUnifiedMapLegendTopics(input);
    const more = buildUnifiedMapLegendMoreRows(input);

    const fish = topics.find((topic) => topic.id === 'Fish');
    assert.ok(fish, 'expected Fish topic');
    assert.deepEqual(fish.rows.map((r) => r.label), ['Water access', 'Stocked', 'Lakes', 'Trout water']);
    assert.equal(fish.rows[0]?.id, 'access');
    assert.equal(fish.rows[0]?.checked, true);
    assert.deepEqual(more.map((r) => r.label), [
      'Scenic vista',
      'Fire tower / lookout',
      'Water source',
      'Rules',
      'River gauges',
      'Tides & harbors',
      'Ocean',
      'Lake & coastal depth',
      'Forecast areas',
      'Storm outlook',
      'Air quality',
      'Satellite',
      'Lightning',
      'Rain, last 24 hours',
      'Forecast temperature',
      'Smoke, model forecast',
    ]);
  });

  test('primary Weather rows include merged Avalanche and keep Radar visible', () => {
    const input = {
      ...legendLayoutFixture,
      checked: defaultUnifiedCheckedIds(),
    };
    const topics = buildUnifiedMapLegendTopics(input);
    const weather = topics.find((topic) => topic.id === 'Weather');
    assert.ok(weather);
    assert.deepEqual(weather.rows.map((r) => r.label), [
      'Places',
      'Weather stations',
      'Cameras',
      'Snow',
      'Snow on the ground',
      'Weather alerts',
      'Avalanche',
      'Radar',
    ]);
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

  test('unified checked backcountry rows enable legend groups for MapLibre', () => {
    const { backcountryEnabled } = deriveMapStatesFromUnifiedChecked(new Set(['trails']), []);
    assert.ok(backcountryEnabled.has('trails'));
    assert.ok(backcountryEnabled.has('group:trails'));
  });

  test('community Photos and Routes toggles do not cross-affect each other', () => {
    const dynamic = unifiedDynamicCommunityLegendIds([]);
    let checked = new Set(dynamic);
    checked = toggleUnifiedLegendRow(checked, 'photos');
    assert.equal(checked.has('photos'), false);
    assert.ok(ACTIVITIES.every((activity) => checked.has(unifiedRouteActivityId(activity))));

    checked = toggleUnifiedLegendRow(checked, 'routes');
    assert.equal(checked.has('photos'), false);
    assert.ok(ACTIVITIES.every((activity) => !checked.has(unifiedRouteActivityId(activity))));

    const { communityFilters: bothOff } = deriveMapStatesFromUnifiedChecked(checked, []);
    assert.equal(bothOff.excludeAll, true);

    const points: MapFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-74, 44] },
          properties: { kind: 'photo', title: 'P', href: '/photos/p1', who: 'A' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-74.1, 44.1] },
          properties: {
            kind: 'route',
            title: 'R',
            href: '/routes/r1',
            who: 'A',
            activity: 'hike',
            trackId: 'r1',
          },
        },
      ],
    };
    const data = exploreData(points, { type: 'FeatureCollection', features: [] });
    assert.equal(visibleItems(data, bothOff).length, 0);

    checked = toggleUnifiedLegendRow(checked, 'routes');
    const { communityFilters: routesOn } = deriveMapStatesFromUnifiedChecked(checked, []);
    assert.deepEqual(routesOn.kinds, ['route']);
    assert.equal(visibleItems(data, routesOn).length, 1);
    assert.equal(visibleItems(data, routesOn)[0]?.kind, 'route');
  });

  test('turning camping off removes site kinds from enabled set', () => {
    const campingOn = new Set(['shelter', 'hut', 'campsite', 'trailhead', 'trails']);
    const campingOff = toggleUnifiedLegendRow(campingOn, UNIFIED_CAMPING_ROW_ID);
    const { backcountryEnabled } = deriveMapStatesFromUnifiedChecked(campingOff, []);
    assert.equal(backcountryEnabled.has('shelter'), false);
    assert.equal(backcountryEnabled.has('hut'), false);
    assert.equal(backcountryEnabled.has('campsite'), false);
    assert.ok(backcountryEnabled.has('trailhead'));
  });
});