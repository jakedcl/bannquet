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
  loadUnifiedLegendCheckedIds,
  sameCheckedIds,
  starterUnifiedCheckedIds,
  toggleUnifiedLegendRow,
  unifiedDynamicCommunityLegendIds,
  unifiedLegendRowSelectionKind,
  unifiedLegendValidIds,
} from '@/lib/maps/unified-map-legend';
import { unifiedLegendTopicHasVisibleRows } from '@/lib/maps/unified-map-legend-layout';
import { decodeMapLayersParam } from '@/lib/maps/map-layers-url';
import { visibleItems, exploreData } from '@/lib/maps/map-explore';
import type { MapFeatureCollection } from '@/lib/posts';
import { ACTIVITIES } from '@/lib/activities';
import {
  migrateUnifiedLegendCheckedIds,
  unifiedRouteActivityId,
} from '@/lib/maps/unified-map-legend-migrate';
import {
  UNIFIED_CAMPING_ROW_ID,
  UNIFIED_RIVER_GAUGES_ROW_ID,
  UNIFIED_TIDES_HARBORS_ROW_ID,
  UNIFIED_VISTAS_ROW_ID,
  unifiedCollapsedRowSpec,
} from '@/lib/maps/unified-map-legend-rows';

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
  test('Hike and Fish rows list the full primary layer set (no More drawer)', () => {
    const input = {
      ...legendLayoutFixture,
      checked: new Set(['boat_launch']),
      fishingCounts: { boat_launch: 2, access: 2, trails: 10, trailhead: 3 },
      backcountryCounts: { trails: 10, trailhead: 3 },
    };
    const topics = buildUnifiedMapLegendTopics(input);
    const more = buildUnifiedMapLegendMoreRows(input);
    assert.equal(more.length, 0);

    const hike = topics.find((topic) => topic.id === 'Backcountry');
    assert.ok(hike);
    assert.equal(hike.label, 'Hike');
    assert.deepEqual(hike.rows.map((r) => r.label), [
      'Trails',
      'Peaks',
      'Camping',
      'Parking',
      'Vistas & fire towers',
    ]);

    const fish = topics.find((topic) => topic.id === 'Fish');
    assert.ok(fish);
    assert.deepEqual(fish.rows.map((r) => r.label), [
      'Water access',
      'Trout waters',
      'Stocked waters',
      'Lakes',
      'Tides & harbors',
      'River gauges',
      'Depth charts',
      'Rules',
    ]);
    assert.equal(fish.rows[0]?.checked, true);
  });

  test('Weather splits conditions checkboxes and overlay radios', () => {
    const input = {
      ...legendLayoutFixture,
      checked: defaultUnifiedCheckedIds(),
    };
    const topics = buildUnifiedMapLegendTopics(input);
    const weather = topics.find((topic) => topic.id === 'Weather');
    assert.ok(weather);
    assert.ok(weather.subsections);
    const conditions = weather.subsections!.find((s) => s.id === 'weather-conditions');
    const overlays = weather.subsections!.find((s) => s.id === 'weather-overlays');
    assert.ok(conditions);
    assert.ok(overlays);
    assert.deepEqual(conditions.rows.map((r) => r.label), [
      'Mountain forecasts',
      'Weather stations',
      'Cameras',
      'Snow & avalanche',
    ]);
    const forecasts = conditions.rows.find((row) => row.id === 'places');
    assert.equal(forecasts?.detail, '72 summits · 18 base towns');
    assert.deepEqual(overlays.rows.map((r) => r.label), [
      'Radar',
      'Weather alerts',
      'Snow on the ground',
      'Satellite',
      'Rain (24h)',
      'Air quality',
      'Smoke',
    ]);
    const snow = conditions.rows.find((row) => row.id === 'snow');
    assert.ok(snow?.detail?.includes('Avalanche'));
    assert.equal(overlays.rows.every((r) => r.selectionKind === 'radio'), true);
  });

  test('topic order is Hike, Fish, Weather, Community', () => {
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
      topics.map((topic) => topic.label),
      ['Hike', 'Fish', 'Weather', 'Community'].filter((label) =>
        topics.some((t) => t.label === label),
      ),
    );
    assert.ok(topics.every(unifiedLegendTopicHasVisibleRows));
  });

  test('first-visit defaults enable fishing parking with trail parking', () => {
    const defaults = defaultUnifiedCheckedIds();
    assert.ok(defaults.has('parking'));
    assert.ok(defaults.has('fishing_parking'));
  });

  test('vistas row toggles vista, firetower, and water_source together', () => {
    const on = toggleUnifiedLegendRow(new Set(), UNIFIED_VISTAS_ROW_ID);
    assert.ok(on.has('vista'));
    assert.ok(on.has('firetower'));
    assert.ok(on.has('water_source'));
    const partial = new Set(['firetower']);
    const rowOn = buildUnifiedMapLegendTopics({
      ...legendLayoutFixture,
      checked: partial,
      backcountryCounts: { firetower: 1 },
    })
      .find((t) => t.id === 'Backcountry')
      ?.rows.find((r) => r.id === UNIFIED_VISTAS_ROW_ID);
    assert.equal(rowOn?.checked, true);
  });

  test('first-visit defaults keep Snow & avalanche off', () => {
    const defaults = defaultUnifiedCheckedIds();
    const snow = unifiedCollapsedRowSpec('snow');
    assert.ok(snow);
    for (const id of snow.memberIds) assert.equal(defaults.has(id), false);
    assert.equal(defaults.has('avalanche'), false);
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

  test('default unified legend includes Pins with Photos and Routes', () => {
    const defaults = defaultUnifiedCheckedIds();
    assert.ok(defaults.has('pins'));
    assert.ok(defaults.has('photos'));
    assert.ok(defaults.has('challenge_peaks'));
    assert.ok(ACTIVITIES.every((activity) => defaults.has(unifiedRouteActivityId(activity))));
  });

  test('community Photos and Routes toggles do not cross-affect each other', () => {
    const dynamic = unifiedDynamicCommunityLegendIds([]);
    let checked = new Set(dynamic);
    checked = toggleUnifiedLegendRow(checked, 'photos');
    assert.equal(checked.has('photos'), false);
    assert.ok(checked.has('pins'));
    assert.ok(ACTIVITIES.every((activity) => checked.has(unifiedRouteActivityId(activity))));

    checked = toggleUnifiedLegendRow(checked, 'routes');
    assert.equal(checked.has('photos'), false);
    assert.ok(ACTIVITIES.every((activity) => !checked.has(unifiedRouteActivityId(activity))));

    const { communityFilters: routesPhotosOff } = deriveMapStatesFromUnifiedChecked(checked, []);
    assert.notEqual(routesPhotosOff.excludeAll, true);
    assert.deepEqual(routesPhotosOff.kinds, ['pin']);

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
    assert.equal(visibleItems(data, routesPhotosOff).length, 0);

    checked = toggleUnifiedLegendRow(checked, 'pins');
    const { communityFilters: allOff } = deriveMapStatesFromUnifiedChecked(checked, []);
    assert.equal(allOff.excludeAll, true);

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

  test('only Tides & harbors and Ocean checked do not fall back to default layers', () => {
    const checked = new Set([
      'tide_station',
      'harbor_met',
      'harbor_water_level',
      'ocean_fishing_area',
      'artificial_reef',
    ]);
    const { backcountryEnabled, fishingEnabled, weatherControls, communityFilters } =
      deriveMapStatesFromUnifiedChecked(checked, []);
    assert.equal(backcountryEnabled.size, 0);
    assert.ok(fishingEnabled.has('tide_station'));
    assert.ok(fishingEnabled.has('ocean_fishing_area'));
    assert.equal(fishingEnabled.has('boat_launch'), false);
    assert.equal(fishingEnabled.has('trails'), false);
    assert.equal(weatherControls.points.size, 0);
    assert.equal(weatherControls.area, null);
    assert.equal(communityFilters.excludeAll, true);
  });

  test('every unified legend row off yields no map layer groups', () => {
    const derived = deriveMapStatesFromUnifiedChecked(new Set(), []);
    assert.equal(derived.backcountryEnabled.size, 0);
    assert.equal(derived.fishingEnabled.size, 0);
    assert.equal(derived.weatherControls.points.size, 0);
    assert.equal(derived.communityFilters.excludeAll, true);
  });

  test('loadUnifiedLegendCheckedIds: null uses defaults, empty array stays empty', () => {
    const dynamic: string[] = [];
    const defaults = defaultUnifiedCheckedIds(dynamic);
    assert.notEqual(defaults.size, 0);
    const fromNull = loadUnifiedLegendCheckedIds(null, dynamic);
    assert.ok(fromNull.size > 0);
    const fromEmpty = loadUnifiedLegendCheckedIds([], dynamic);
    assert.equal(fromEmpty.size, 0);
    const derivedEmpty = deriveMapStatesFromUnifiedChecked(fromEmpty, []);
    assert.equal(derivedEmpty.backcountryEnabled.size, 0);
    assert.equal(derivedEmpty.fishingEnabled.size, 0);
  });

  test('a first visit starts with a few known layers, far fewer than everything', () => {
    const starter = starterUnifiedCheckedIds();
    const valid = unifiedLegendValidIds();
    for (const id of starter) assert.ok(valid.has(id), id);
    assert.ok(starter.has('challenge_peaks'));
    assert.ok(starter.has('places'));
    const derived = deriveMapStatesFromUnifiedChecked(starter, []);
    assert.equal(derived.fishingEnabled.size, 0);
    assert.equal(derived.weatherControls.points.has('stations'), false);
    assert.equal(sameCheckedIds(starter, new Set([...starter].reverse())), true);
    assert.equal(sameCheckedIds(starter, toggleUnifiedLegendRow(starter, 'stations')), false);
  });

  test('?layers= accepts collapsed-row member catalog ids', () => {
    const valid = unifiedLegendValidIds();
    const raw =
      'tide_station,harbor_met,harbor_water_level,ocean_fishing_area,artificial_reef';
    const parsed = decodeMapLayersParam(raw, valid);
    assert.ok(parsed);
    assert.equal(parsed.size, 5);
    assert.ok(parsed.has('ocean_fishing_area'));
    assert.ok(parsed.has('tide_station'));
  });

  test('Water access and Parking toggle independent member ids', () => {
    const accessOn = toggleUnifiedLegendRow(new Set(), 'access');
    assert.ok(accessOn.has('boat_launch'));
    assert.equal(accessOn.has('parking'), false);
    assert.equal(accessOn.has('fishing_parking'), false);

    const parkingOn = toggleUnifiedLegendRow(new Set(), 'parking');
    assert.ok(parkingOn.has('parking'));
    assert.ok(parkingOn.has('fishing_parking'));
    assert.equal(parkingOn.has('boat_launch'), false);
  });

  test('Tides & harbors row includes ocean layers', () => {
    const tidesOn = toggleUnifiedLegendRow(new Set(), UNIFIED_TIDES_HARBORS_ROW_ID);
    assert.ok(tidesOn.has('tide_station'));
    assert.ok(tidesOn.has('harbor_met'));
    assert.ok(tidesOn.has('harbor_water_level'));
    assert.ok(tidesOn.has('ocean_fishing_area'));
    assert.ok(tidesOn.has('artificial_reef'));
  });
});