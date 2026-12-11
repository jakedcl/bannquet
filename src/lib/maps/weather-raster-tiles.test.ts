import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEATHER_BACKGROUND_IDS } from './objects/weather-controls';
import { radarFrameTimes, weatherRasterTiles } from './weather-raster-tiles';

test('radar, satellite, lightning, rain and snow depth are drawn; the image-only products are not', () => {
  for (const id of ['imagery:radar', 'imagery:goes-color', 'imagery:goes-ir', 'imagery:goes-lightning', 'imagery:rain-24h', 'imagery:nohrsc']) {
    assert.ok(weatherRasterTiles(id), id);
  }
  for (const id of ['imagery:wpc-snow', 'imagery:nerfc-snow']) {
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

test('radar loop: six frames, ten minutes apart, oldest first, newest behind now', () => {
  const now = Date.parse('2026-12-11T09:07:30Z');
  const times = radarFrameTimes(now);
  assert.equal(times.length, 6);
  assert.equal(times[5], '2026-12-11T08:50:00Z');
  assert.equal(times[0], '2026-12-11T08:00:00Z');
  const url = weatherRasterTiles('imagery:radar')!.tilesAtTime!(times[0])[0];
  assert.match(url, /time=2026-12-11T08:00:00Z/);
});
