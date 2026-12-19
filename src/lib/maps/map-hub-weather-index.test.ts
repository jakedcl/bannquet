import assert from 'node:assert/strict';
import test from 'node:test';
import { loadWeatherHubSearchItemsFromFiles } from './map-hub-weather-index';

test('loadWeatherHubSearchItems only includes coordinates', () => {
  const items = loadWeatherHubSearchItemsFromFiles();
  assert.ok(items.length > 0);
  for (const item of items) {
    assert.ok(item.mapHref);
    assert.match(item.mapHref, /[?&]lat=/);
    assert.match(item.mapHref, /[?&]lng=/);
    assert.ok(item.group === 'weather_station' || item.group === 'weather_webcam');
  }
});