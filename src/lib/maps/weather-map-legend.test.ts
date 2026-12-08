import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildWeatherMapLegendRowsFromObjects,
  defaultWeatherMapLegendRows,
  weatherHubSearchGroupAllowed,
  weatherMapLegendSwatch,
  weatherLegendEnabledFromCheckedRowIds,
  WEATHER_IMAGERY_LEGEND,
} from './weather-map-legend';
import { defaultWeatherLegendEnabled } from '@/lib/maps/objects/weather-legend';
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

test('defaultWeatherMapLegendRows matches default enabled layers', () => {
  const objects = weatherMapObjectsFromConfig();
  const rows = defaultWeatherMapLegendRows(objects);
  assert.ok(rows.some((row) => row.id === 'places' && row.checked));
  assert.ok(rows.some((row) => row.id === 'avalanche' && row.checked));
  const imagery = rows.filter((row) => row.group === 'imagery');
  assert.equal(imagery.length, WEATHER_IMAGERY_LEGEND.length);
  assert.ok(imagery.every((row) => !row.checked));
});

test('weatherLegendEnabledFromCheckedRowIds restores toggles', () => {
  const objects = weatherMapObjectsFromConfig();
  const defaults = defaultWeatherMapLegendRows(objects);
  const checked = new Set(['places', 'webcams', 'imagery:radar']);
  const enabled = weatherLegendEnabledFromCheckedRowIds(defaults, checked);
  assert.ok(enabled.has('places'));
  assert.ok(enabled.has('webcams'));
  assert.ok(enabled.has('imagery:radar'));
  assert.equal(enabled.has('avalanche'), false);
});

test('weatherHubSearchGroupAllowed respects legend layers', () => {
  const enabled = defaultWeatherLegendEnabled(weatherMapObjectsFromConfig());
  assert.ok(weatherHubSearchGroupAllowed(enabled, 'weather_place'));
  assert.equal(weatherHubSearchGroupAllowed(enabled, 'weather_station'), false);

  const withStations = new Set(enabled);
  withStations.add('stations');
  assert.ok(weatherHubSearchGroupAllowed(withStations, 'weather_station'));
  assert.equal(weatherHubSearchGroupAllowed(withStations, 'weather_webcam'), false);
});

test('buildWeatherMapLegendRowsFromObjects includes station subgroup rows when present', () => {
  const objects = weatherMapObjectsFromConfig();
  const enabled = new Set(defaultWeatherLegendEnabled(objects));
  enabled.add('stations');
  const rows = buildWeatherMapLegendRowsFromObjects(objects, enabled, new Set());
  const stationRows = rows.filter((row) => row.group === 'stations');
  assert.ok(stationRows.some((row) => row.id === 'stations'));
});