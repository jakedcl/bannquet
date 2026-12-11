import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEATHER_BACKGROUND_IDS } from './objects/weather-controls';
import { weatherRasterTiles } from './weather-raster-tiles';

test('radar, satellite and lightning are drawn; the three image-only products are not', () => {
  for (const id of ['imagery:radar', 'imagery:goes-color', 'imagery:goes-lightning']) {
    assert.ok(weatherRasterTiles(id), id);
  }
  for (const id of ['imagery:wpc-snow', 'imagery:nohrsc', 'imagery:nerfc-snow']) {
    assert.equal(weatherRasterTiles(id), null, id);
  }
  assert.equal(weatherRasterTiles(null), null);
});

test('every drawn picture is a real background id with a credit and https tiles', () => {
  for (const id of WEATHER_BACKGROUND_IDS) {
    const spec = weatherRasterTiles(id);
    if (!spec) continue;
    assert.ok(spec.attribution.length > 0);
    for (const url of spec.tiles) assert.match(url, /^https:\/\//);
  }
});
