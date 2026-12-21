import assert from 'node:assert/strict';
import test from 'node:test';
import { objectMatchesWeatherLegend, weatherLegendGroups, weatherLegendLayerIsLazy } from './weather-legend';
import { weatherLegendIdForObject } from './weather';
import { weatherMapObjectsFromConfig } from './weather-map-catalog.server';
import { WEATHER_IMAGERY_LEGEND } from '../weather-map-legend';
import {
  defaultWeatherControls,
  setWeatherArea,
  setWeatherBackground,
  toggleWeatherPoint,
  toggleWeatherStationType,
  weatherCheckedIdsFromControls,
  weatherControlForLayerId,
  weatherControlsFromSavedIds,
  weatherEnabledFromControls,
  WEATHER_AREA_IDS,
  WEATHER_BACKGROUND_IDS,
  WEATHER_POINT_IDS,
  WEATHER_STATION_TYPE_IDS,
} from './weather-controls';

/** Which of the three controls reaches each id the weather map had before them. Written out by hand on purpose. */
const EXPECTED_CONTROL = {
  places: 'point',
  forecast: 'point',
  stations: 'point',
  'station:summit': 'stationType',
  'station:mountainside': 'stationType',
  'station:road': 'stationType',
  'station:airport': 'stationType',
  'station:weather': 'stationType',
  'station:observer': 'stationType',
  webcams: 'point',
  snow: 'point',
  avalanche: 'area',
  'avg-guidance': 'point',
  alerts: 'area',
  'winter-storm-impacts': 'area',
  'lsr-snow': 'point',
  'air-quality': 'area',
  observations: 'point',
  'imagery:radar': 'background',
  'imagery:goes-color': 'background',
  'imagery:goes-ir': 'background',
  'imagery:rain-24h': 'background',
  'imagery:nohrsc': 'background',
  'imagery:smoke': 'background',
} as const;
const OLD_LAYER_IDS = Object.keys(EXPECTED_CONTROL) as (keyof typeof EXPECTED_CONTROL)[];

test('every old layer id is covered by exactly one of the new controls', () => {
  for (const id of OLD_LAYER_IDS) {
    assert.equal(weatherControlForLayerId(id), EXPECTED_CONTROL[id], `${id} should be a ${EXPECTED_CONTROL[id]} control`);
  }
  const fromControls = [...WEATHER_POINT_IDS, ...WEATHER_STATION_TYPE_IDS, ...WEATHER_AREA_IDS, ...WEATHER_BACKGROUND_IDS];
  assert.equal(new Set(fromControls).size, fromControls.length);
  assert.deepEqual([...fromControls].sort(), [...OLD_LAYER_IDS].sort());
});

test('the hand-written id list matches what the old legend and the map objects actually produce', async () => {
  const objects = await weatherMapObjectsFromConfig();
  const allOn = new Set<string>(OLD_LAYER_IDS);
  const fromLegend = weatherLegendGroups(objects, allOn).map((toggle) => toggle.id as string);
  for (const id of [...fromLegend, ...WEATHER_IMAGERY_LEGEND.map((row) => row.id as string)]) {
    assert.ok((OLD_LAYER_IDS as string[]).includes(id), `old legend id ${id} missing from the list`);
  }
  for (const object of objects) {
    const id = weatherLegendIdForObject(object);
    if (id) assert.notEqual(weatherControlForLayerId(id), null, `${object.type} maps to ${id}, which no control covers`);
  }
});

test('every lazy layer is still selectable, and the radio controls hold exactly one choice', () => {
  for (const id of OLD_LAYER_IDS) {
    if (!weatherLegendLayerIsLazy(id)) continue;
    const control = weatherControlForLayerId(id);
    assert.ok(control === 'point' || control === 'area', `${id} is lazy but not selectable`);
  }
  let controls = defaultWeatherControls();
  for (const id of WEATHER_AREA_IDS) {
    controls = setWeatherArea(controls, id);
    const enabled = weatherEnabledFromControls(controls);
    assert.ok(enabled.has(id));
    assert.equal(WEATHER_AREA_IDS.filter((a) => enabled.has(a)).length, 1);
  }
  for (const id of WEATHER_BACKGROUND_IDS) {
    controls = setWeatherBackground(controls, id);
    const enabled = weatherEnabledFromControls(controls);
    assert.ok(enabled.has(id));
    assert.equal(WEATHER_BACKGROUND_IDS.filter((b) => enabled.has(b)).length, 1);
  }
  assert.equal(setWeatherArea(controls, null).area, null);
});

test('avalanche weather shows configured points without fetching a layer', async () => {
  const layer = 'avg-guidance';
  const objects = (await weatherMapObjectsFromConfig()).filter((object) =>
    weatherLegendIdForObject(object) === layer && object.locationKind === 'point',
  );
  assert.ok(objects.length > 0);
  assert.equal(weatherLegendLayerIsLazy(layer), false);

  const defaults = defaultWeatherControls();
  const off = weatherEnabledFromControls(defaults);
  const on = weatherEnabledFromControls(toggleWeatherPoint(defaults, layer));
  assert.ok(objects.every((point) => !objectMatchesWeatherLegend(point, off)));
  assert.ok(objects.every((point) => objectMatchesWeatherLegend(point, on)));
});

test('defaults match the old first paint: mountains and avalanche zones', () => {
  const enabled = weatherEnabledFromControls(defaultWeatherControls());
  assert.deepEqual([...enabled].sort(), ['avalanche', 'places']);
});

test('stations are one toggle; the type filter narrows them and the last type off turns them off', () => {
  let controls = toggleWeatherPoint(defaultWeatherControls(), 'stations');
  let enabled = weatherEnabledFromControls(controls);
  assert.ok(enabled.has('stations'));
  assert.ok(WEATHER_STATION_TYPE_IDS.every((id) => enabled.has(id)));

  for (const id of WEATHER_STATION_TYPE_IDS.slice(1)) controls = toggleWeatherStationType(controls, id);
  enabled = weatherEnabledFromControls(controls);
  assert.deepEqual(WEATHER_STATION_TYPE_IDS.filter((id) => enabled.has(id)), ['station:summit']);

  controls = toggleWeatherStationType(controls, 'station:summit');
  assert.equal(controls.points.has('stations'), false);
  assert.equal(controls.stationTypes.size, WEATHER_STATION_TYPE_IDS.length);
  enabled = weatherEnabledFromControls(controls);
  assert.equal(WEATHER_STATION_TYPE_IDS.some((id) => enabled.has(id)), false);
});

test('an old saved list becomes controls without losing what was on', () => {
  const old = ['places', 'webcams', 'stations', 'station:summit', 'station:road', 'alerts', 'imagery:radar', 'observations'];
  const controls = weatherControlsFromSavedIds(old);
  assert.deepEqual([...controls.points].sort(), ['observations', 'places', 'stations', 'webcams']);
  assert.deepEqual([...controls.stationTypes].sort(), ['station:road', 'station:summit']);
  assert.equal(controls.area, 'alerts');
  assert.equal(controls.background, 'imagery:radar');
  const enabled = weatherEnabledFromControls(controls);
  for (const id of old) assert.ok(enabled.has(id), `${id} lost in the move`);
});

test('an old list with two shaded areas keeps one of them, and station types default to all', () => {
  const controls = weatherControlsFromSavedIds(['places', 'stations', 'avalanche', 'air-quality', 'imagery:nohrsc', 'imagery:radar']);
  assert.equal(controls.area, 'avalanche');
  assert.equal(controls.background, 'imagery:radar');
  assert.equal(controls.stationTypes.size, WEATHER_STATION_TYPE_IDS.length);
});

test('removed map layers in a saved list are ignored', () => {
  const controls = weatherControlsFromSavedIds([
    'places',
    'drought',
    'imagery:ozone',
    'imagery:pm25',
    'imagery:goes-airmass',
    'imagery:ims-snow',
    'forecast-zones',
    'spc-outlook',
    'imagery:goes-lightning',
    'imagery:ndfd-temp-3h',
    'imagery:ndfd-temp-24h',
  ]);
  assert.equal(controls.area, null);
  assert.equal(controls.background, null);
  assert.ok(controls.points.has('places'));
});

test('an empty saved list means everything off, and unknown ids are ignored', () => {
  const none = weatherControlsFromSavedIds([]);
  assert.equal(none.points.size, 0);
  assert.equal(none.area, null);
  assert.equal(none.background, null);
  assert.equal(weatherControlsFromSavedIds(['gone', 'places']).points.size, 1);
});

test('saved image-only snow choices are dropped while drawable choices are restored', () => {
  for (const removed of ['imagery:wpc-snow', 'imagery:nerfc-snow']) {
    const controls = weatherControlsFromSavedIds(['places', removed]);
    assert.ok(controls.points.has('places'));
    assert.equal(controls.background, null);
    assert.ok(!weatherCheckedIdsFromControls(controls).includes(removed));
    assert.equal(weatherControlsFromSavedIds([removed, 'imagery:nohrsc']).background, 'imagery:nohrsc');
  }
});

test('saving and reading back gives the same controls', () => {
  let controls = toggleWeatherPoint(toggleWeatherPoint(defaultWeatherControls(), 'stations'), 'webcams');
  controls = toggleWeatherStationType(controls, 'station:airport');
  controls = setWeatherBackground(setWeatherArea(controls, 'air-quality'), 'imagery:nohrsc');
  const back = weatherControlsFromSavedIds(weatherCheckedIdsFromControls(controls));
  assert.deepEqual([...back.points].sort(), [...controls.points].sort());
  assert.deepEqual([...back.stationTypes].sort(), [...controls.stationTypes].sort());
  assert.equal(back.area, 'air-quality');
  assert.equal(back.background, 'imagery:nohrsc');
});