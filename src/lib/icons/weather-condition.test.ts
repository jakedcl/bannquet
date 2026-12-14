import assert from 'node:assert/strict';
import test from 'node:test';
import { conditionIcon } from './weather-condition';

test('forecast words pick the strongest weather', () => {
  assert.equal(conditionIcon('Chance Showers And Thunderstorms'), 'storm');
  assert.equal(conditionIcon('Rain And Snow Likely'), 'mix');
  assert.equal(conditionIcon('Freezing Drizzle'), 'mix');
  assert.equal(conditionIcon('Snow Showers'), 'cloud_snow');
  assert.equal(conditionIcon('Chance Rain Showers'), 'rain');
  assert.equal(conditionIcon('Patchy Fog'), 'fog');
});

test('sky words follow day and night', () => {
  assert.equal(conditionIcon('Mostly Cloudy'), 'cloud');
  assert.equal(conditionIcon('Partly Cloudy', false), 'partly_night');
  assert.equal(conditionIcon('Mostly Sunny'), 'forecast');
  assert.equal(conditionIcon('Sunny'), 'sun');
  assert.equal(conditionIcon('Clear', false), 'clear_night');
  assert.equal(conditionIcon('Mostly Sunny and Breezy'), 'forecast');
  assert.equal(conditionIcon('Windy'), 'wind');
});

test('no words we know, no icon', () => {
  assert.equal(conditionIcon(''), null);
  assert.equal(conditionIcon(null), null);
  assert.equal(conditionIcon('Hot'), null);
});
