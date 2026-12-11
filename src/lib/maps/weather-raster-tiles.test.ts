import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WEATHER_BACKGROUND_IDS } from './objects/weather-controls';
import { hourStartMs, radarFrameTimes, weatherRasterTiles } from './weather-raster-tiles';

test('every background picture is drawn except the two image-only products', () => {
  for (const id of WEATHER_BACKGROUND_IDS.filter((x) => x !== 'imagery:wpc-snow' && x !== 'imagery:nerfc-snow')) {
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

test('forecast temperature and the air models say what they are; the rest are observed pictures', () => {
  for (const id of ['imagery:ndfd-temp-3h', 'imagery:ndfd-temp-24h']) assert.equal(weatherRasterTiles(id)!.kind, 'forecast', id);
  for (const id of ['imagery:smoke', 'imagery:ozone', 'imagery:pm25']) assert.equal(weatherRasterTiles(id)!.kind, 'model', id);
  for (const id of ['imagery:radar', 'imagery:goes-airmass', 'imagery:ims-snow', 'imagery:nohrsc']) assert.equal(weatherRasterTiles(id)!.kind, undefined, id);
});

test('the time-enabled air models ask for the start of the current hour', () => {
  const now = Date.parse('2026-12-11T09:27:10Z');
  assert.equal(hourStartMs(now), Date.parse('2026-12-11T09:00:00Z'));
  for (const id of ['imagery:smoke', 'imagery:ozone', 'imagery:pm25']) {
    const url = weatherRasterTiles(id)!.tilesNow!(now)[0];
    assert.match(url, /time=1796979600000$/);
    assert.match(url, /\{bbox-epsg-3857\}/);
  }
});

test('forecast temperature uses the 3-hour and 24-hour image layers of the NDFD service', () => {
  assert.match(weatherRasterTiles('imagery:ndfd-temp-3h')!.tiles[0], /NDFD_temp\/MapServer\/export\?.*layers=show:12&/);
  assert.match(weatherRasterTiles('imagery:ndfd-temp-24h')!.tiles[0], /layers=show:40&/);
});
