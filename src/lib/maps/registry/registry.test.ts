import assert from 'node:assert/strict';
import test from 'node:test';
import { BACKCOUNTRY_LEGEND_ENTRIES } from '@/lib/maps/layers/backcountry-meta';
import { FISHING_LEGEND_ENTRIES, FISHING_LEGEND_ROWS } from '@/lib/maps/layers/fishing-meta';
import { fishingLegendRowLayerIds } from '@/lib/maps/layers/fishing-legend-controls';
import {
  WEATHER_AREA_IDS,
  WEATHER_BACKGROUND_IDS,
  WEATHER_POINT_IDS,
  WEATHER_STATION_TYPE_IDS,
} from '@/lib/maps/objects/weather-controls';
import { WEATHER_REGISTRY_ORDER } from '@/lib/maps/registry/derive-weather';
import { mapLayerRegistryForMap } from '@/lib/maps/registry/index';
import { communityLegacyLegendIds } from '@/lib/maps/community-map-legend';
import {
  assertMapLayerRegistryValid,
  mapLayerRegistryEntry,
  MAP_LAYER_REGISTRY,
  renderedLayerRegistryIdsForMap,
} from '@/lib/maps/registry/index';

test('map layer registry has unique ids and valid groups', () => {
  assert.doesNotThrow(() => assertMapLayerRegistryValid());
});

test('weather registry control order matches saved-state tuples', () => {
  const byControl = (control: string) =>
    mapLayerRegistryForMap('weather')
      .filter((e) => e.weather?.control === control)
      .map((e) => e.id);
  assert.deepEqual(byControl('point'), [...WEATHER_REGISTRY_ORDER.point]);
  assert.deepEqual(byControl('stationType'), [...WEATHER_REGISTRY_ORDER.stationType]);
  assert.deepEqual(byControl('area'), [...WEATHER_REGISTRY_ORDER.area]);
  assert.deepEqual(byControl('background'), [...WEATHER_REGISTRY_ORDER.background]);
});

test('every legend row rendered on each map is registered', () => {
  const backcountryIds = BACKCOUNTRY_LEGEND_ENTRIES.map((entry) => entry.id);
  for (const id of backcountryIds) {
    assert.ok(mapLayerRegistryEntry(id)?.maps.backcountry, `backcountry legend id missing from registry: ${id}`);
  }

  for (const row of FISHING_LEGEND_ROWS) {
    assert.ok(mapLayerRegistryEntry(row.id)?.maps.fishing, `fishing row missing: ${row.id}`);
  }
  for (const entry of FISHING_LEGEND_ENTRIES) {
    assert.ok(mapLayerRegistryEntry(entry.id)?.maps.fishing, `fishing catalog entry missing: ${entry.id}`);
  }

  const weatherIds = [
    ...WEATHER_POINT_IDS,
    ...WEATHER_STATION_TYPE_IDS,
    ...WEATHER_AREA_IDS,
    ...WEATHER_BACKGROUND_IDS,
  ];
  for (const id of weatherIds) {
    assert.ok(mapLayerRegistryEntry(id)?.maps.weather, `weather layer missing: ${id}`);
  }

  for (const id of communityLegacyLegendIds()) {
    assert.ok(mapLayerRegistryEntry(id)?.maps.community, `community legend id missing: ${id}`);
  }
});

test('fishing MapLibre layers tie to a registry catalog entry', () => {
  const registryIds = new Set(renderedLayerRegistryIdsForMap('fishing'));
  for (const row of FISHING_LEGEND_ROWS) {
    for (const layerId of fishingLegendRowLayerIds(row.id)) {
      assert.ok(layerId.startsWith('bannquet-'), layerId);
    }
    for (const entry of FISHING_LEGEND_ENTRIES.filter((e) => e.row === row.id)) {
      assert.ok(registryIds.has(entry.id), `catalog entry not registered: ${entry.id}`);
    }
  }
});

test('parking and fishing_parking are separate registry entries', () => {
  const parking = mapLayerRegistryEntry('parking');
  const fishingParking = mapLayerRegistryEntry('fishing_parking');
  assert.ok(parking?.maps.backcountry && !parking.maps.fishing);
  assert.ok(fishingParking?.maps.fishing && !fishingParking.maps.backcountry);
  assert.equal(MAP_LAYER_REGISTRY.filter((e) => e.id === 'parking').length, 1);
  assert.equal(MAP_LAYER_REGISTRY.filter((e) => e.id === 'fishing_parking').length, 1);
});

test('boat_launch registry entry covers fishing access GIS kinds', () => {
  const boatLaunch = mapLayerRegistryEntry('boat_launch');
  assert.ok(boatLaunch?.maps.fishing);
  assert.equal(boatLaunch?.fishing?.role, 'catalog');
  assert.equal(boatLaunch?.dataSource.kind, 'official-pmtiles');
});