import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultWeatherLegendEnabled, weatherLegendGroups } from '@/lib/maps/objects/weather-legend';
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather-map-catalog.server';

test('weather legend defaults keep first paint light', async () => {
  const objects = await weatherMapObjectsFromConfig();
  const enabled = defaultWeatherLegendEnabled(objects);
  assert.ok(enabled.has('places'));
  assert.ok(enabled.has('avalanche'));
  assert.equal(enabled.has('stations'), false);
  const toggles = weatherLegendGroups(objects, enabled);
  const stations = toggles.find((t) => t.id === 'stations');
  assert.equal(stations?.enabled, false);
});