import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEATHER_BACKGROUND_IDS } from './objects/weather-controls';
import { hourStartMs, radarFrameTimes, weatherRasterTiles } from './weather-raster-tiles';

test('every selectable background picture has a tile source', () => {
  for (const id of ['imagery:wpc-snow', 'imagery:nerfc-snow']) {
    assert.equal(weatherRasterTiles(id), null, id);
  }
  assert.equal(weatherRasterTiles(null), null);
  for (const id of WEATHER_BACKGROUND_IDS) {
    const spec = weatherRasterTiles(id);
    assert.ok(spec, id);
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

test('the smoke model says what it is; the rest are observed pictures', () => {
  assert.equal(weatherRasterTiles('imagery:smoke')!.kind, 'model');
  for (const id of ['imagery:radar', 'imagery:nohrsc', 'imagery:goes-color']) assert.equal(weatherRasterTiles(id)!.kind, undefined, id);
  for (const id of ['imagery:goes-airmass', 'imagery:ims-snow', 'imagery:ozone', 'imagery:pm25', 'imagery:ndfd-temp-3h', 'imagery:goes-lightning']) {
    assert.equal(weatherRasterTiles(id), null, id);
  }
});

test('the time-enabled smoke model asks for the start of the current hour', () => {
  const now = Date.parse('2026-12-11T09:27:10Z');
  assert.equal(hourStartMs(now), Date.parse('2026-12-11T09:00:00Z'));
  const url = weatherRasterTiles('imagery:smoke')!.tilesNow!(now)[0];
  assert.match(url, /time=1796979600000$/);
  assert.match(url, /\{bbox-epsg-3857\}/);
});

