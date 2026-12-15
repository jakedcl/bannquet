import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatMapCoord,
  pointForecastErrorModel,
  pointForecastPopupModel,
} from './point-forecast-popup';

test('formatMapCoord prints signed hemisphere labels', () => {
  assert.equal(formatMapCoord(44.1128, -73.9237), '44.11°N, 73.92°W');
});

test('point forecast popup uses NWS grid wording and Forecast tag', () => {
  const model = pointForecastPopupModel(44.1, -73.9, {
    lat: 44.1,
    lon: -73.9,
    periodName: 'This Afternoon',
    temperature: 48,
    shortForecast: 'Partly Sunny',
    windSpeed: 'up to 15 mph',
    windDirection: 'NW',
  });
  assert.equal(model.kindLabel, 'NWS grid forecast');
  assert.deepEqual(model.reading, {
    value: '48°',
    label: 'This Afternoon',
    tag: 'Forecast',
  });
  assert.deepEqual(model.details, ['Partly Sunny', 'Wind NW up to 15 mph']);
  assert.equal(model.links.some((link) => link.kind === 'mountain'), true);
  assert.equal(model.source?.name, 'National Weather Service');
});

test('error model says forecast could not load', () => {
  const model = pointForecastErrorModel(40, -74);
  assert.match(model.note ?? '', /could not be loaded/i);
  assert.equal(model.reading, undefined);
});