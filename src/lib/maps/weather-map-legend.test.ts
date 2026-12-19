import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildWeatherLegendSections,
  weatherHubSearchGroupAllowed,
  weatherMapLegendSwatch,
  WEATHER_BACKGROUND_GROUPS,
  WEATHER_IMAGERY_LEGEND,
} from './weather-map-legend';
import { WEATHER_BACKGROUND_IDS, defaultWeatherControls, setWeatherArea, toggleWeatherPoint } from '@/lib/maps/objects/weather-controls';
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather-map-catalog.server';

test('weatherMapLegendSwatch uses gradients for overlays and imagery', () => {
  const alerts = weatherMapLegendSwatch('alerts');
  assert.equal(alerts.kind, 'gradient');

  const radar = weatherMapLegendSwatch('imagery:radar');
  assert.equal(radar.kind, 'gradient');
  if (radar.kind === 'gradient') {
    assert.equal(radar.stops.length, WEATHER_IMAGERY_LEGEND[0]!.gradient.length);
  }
});

test('the default controls show mountains and the avalanche zones, with nothing behind them', async () => {
  const sections = buildWeatherLegendSections(await weatherMapObjectsFromConfig(), defaultWeatherControls(), new Set());
  assert.deepEqual(sections.points.filter((row) => row.checked).map((row) => row.id), ['places']);
  assert.deepEqual(sections.areas.filter((row) => row.checked).map((row) => row.id), ['avalanche']);
  assert.equal(sections.backgrounds.filter((row) => row.checked).length, 0);
  assert.equal(sections.backgrounds.length, WEATHER_IMAGERY_LEGEND.length);
});

test('the Stations section groups weather, readings, snow and cameras apart from reports and forecasts', async () => {
  const sections = buildWeatherLegendSections(await weatherMapObjectsFromConfig(), defaultWeatherControls(), new Set());
  assert.deepEqual(sections.stations.map(({ id, label }) => [id, label]), [
    ['stations', 'Weather'], ['observations', 'Latest readings'], ['snow', 'Snow'], ['webcams', 'Cameras'],
  ]);
  assert.deepEqual(sections.points.map((row) => row.id), ['places', 'avg-guidance', 'lsr-snow', 'forecast']);
  assert.equal(sections.stationTypes.length, 6);
  assert.ok(sections.stationTypes.some((row) => typeof row.count === 'number' && row.count > 0));
});

test('Latest readings counts loaded observations', async () => {
  const objects = await weatherMapObjectsFromConfig();
  const controls = toggleWeatherPoint(defaultWeatherControls(), 'observations');
  const readings = (rows: typeof objects) => buildWeatherLegendSections(rows, controls, new Set())
    .stations.find((row) => row.id === 'observations');
  assert.equal(readings(objects)?.count, undefined);
  const station = objects.find((object) => object.type === 'weather-station' && object.locationKind === 'point');
  assert.ok(station);
  assert.equal(readings([...objects, { ...station, id: `obs:${station.id}`, type: 'weather-observation' }])?.count, 1);
});

test('picking another shaded area leaves exactly one area checked', async () => {
  const controls = setWeatherArea(toggleWeatherPoint(defaultWeatherControls(), 'webcams'), 'alerts');
  const sections = buildWeatherLegendSections(await weatherMapObjectsFromConfig(), controls, new Set(['alerts']));
  assert.deepEqual(sections.areas.filter((row) => row.checked).map((row) => row.id), ['alerts']);
  assert.equal(sections.areas.find((row) => row.id === 'alerts')?.loading, true);
  assert.ok(sections.stations.find((row) => row.id === 'webcams')?.checked);
});

test('weatherHubSearchGroupAllowed respects the points that are on', () => {
  const enabled = new Set(['places', 'avalanche']);
  assert.ok(weatherHubSearchGroupAllowed(enabled, 'weather_place'));
  assert.equal(weatherHubSearchGroupAllowed(enabled, 'weather_station'), false);

  const withStations = new Set(enabled);
  withStations.add('stations');
  assert.ok(weatherHubSearchGroupAllowed(withStations, 'weather_station'));
  assert.equal(weatherHubSearchGroupAllowed(withStations, 'weather_webcam'), false);
});

test('every background picture sits under exactly one heading, in the same order as the id list', () => {
  const grouped = WEATHER_BACKGROUND_GROUPS.flatMap((group) => [...group.ids]);
  assert.deepEqual(grouped, [...WEATHER_BACKGROUND_IDS]);
  assert.deepEqual(WEATHER_IMAGERY_LEGEND.map((row) => row.id), [...WEATHER_BACKGROUND_IDS]);
});

test('model forecast pictures are named as such in the legend', () => {
  const label = (id: string) => WEATHER_IMAGERY_LEGEND.find((row) => row.id === id)!.label;
  assert.match(label('imagery:smoke'), /model forecast/);
});

test('niche layers are marked for the More section', async () => {
  const sections = buildWeatherLegendSections(await weatherMapObjectsFromConfig(), defaultWeatherControls(), new Set());
  assert.equal(sections.stations.find((row) => row.id === 'webcams')?.more, true);
  assert.equal(sections.points.find((row) => row.id === 'lsr-snow')?.more, true);
  assert.equal(sections.areas.find((row) => row.id === 'air-quality')?.more, true);
  assert.equal(sections.backgrounds.find((row) => row.id === 'imagery:radar')?.more, false);
  assert.equal(sections.backgrounds.find((row) => row.id === 'imagery:goes-color')?.more, true);
});
