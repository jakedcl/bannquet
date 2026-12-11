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
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather';

test('weatherMapLegendSwatch uses gradients for overlays and imagery', () => {
  const alerts = weatherMapLegendSwatch('alerts');
  assert.equal(alerts.kind, 'gradient');

  const radar = weatherMapLegendSwatch('imagery:radar');
  assert.equal(radar.kind, 'gradient');
  if (radar.kind === 'gradient') {
    assert.equal(radar.stops.length, WEATHER_IMAGERY_LEGEND[0]!.gradient.length);
  }
});

test('the default controls show mountains and the avalanche zones, with nothing behind them', () => {
  const sections = buildWeatherLegendSections(weatherMapObjectsFromConfig(), defaultWeatherControls(), new Set());
  assert.deepEqual(sections.points.filter((row) => row.checked).map((row) => row.id), ['places']);
  assert.deepEqual(sections.areas.filter((row) => row.checked).map((row) => row.id), ['avalanche']);
  assert.equal(sections.backgrounds.filter((row) => row.checked).length, 0);
  assert.equal(sections.backgrounds.length, WEATHER_IMAGERY_LEGEND.length);
});

test('stations are one row with the six types listed apart, each with a count', () => {
  const sections = buildWeatherLegendSections(weatherMapObjectsFromConfig(), defaultWeatherControls(), new Set());
  assert.equal(sections.points.filter((row) => row.id === 'stations').length, 1);
  assert.equal(sections.points.filter((row) => row.id.startsWith('station:')).length, 0);
  assert.equal(sections.stationTypes.length, 6);
  assert.ok(sections.stationTypes.some((row) => typeof row.count === 'number' && row.count > 0));
});

test('picking another shaded area leaves exactly one area checked', () => {
  const controls = setWeatherArea(toggleWeatherPoint(defaultWeatherControls(), 'webcams'), 'alerts');
  const sections = buildWeatherLegendSections(weatherMapObjectsFromConfig(), controls, new Set(['alerts']));
  assert.deepEqual(sections.areas.filter((row) => row.checked).map((row) => row.id), ['alerts']);
  assert.equal(sections.areas.find((row) => row.id === 'alerts')?.loading, true);
  assert.ok(sections.points.find((row) => row.id === 'webcams')?.checked);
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

test('forecast and model pictures are named as such in the legend', () => {
  const label = (id: string) => WEATHER_IMAGERY_LEGEND.find((row) => row.id === id)!.label;
  assert.match(label('imagery:ndfd-temp-3h'), /^Forecast temperature/);
  assert.match(label('imagery:smoke'), /model forecast/);
  assert.match(label('imagery:ozone'), /model forecast/);
});
