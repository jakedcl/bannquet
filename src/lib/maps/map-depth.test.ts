import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  DEPTH_LAYER_IDS,
  depthNhLakeFillsTileUrl,
  depthNhLakeLinesTileUrl,
  depthNoaaTileUrl,
  DEPTH_NOTE_LINKS,
  NOAA_WMS_DEPTH_LAYERS,
  parseDepthBbox,
  VCGI_BATHY_TILES,
} from './map-depth';

describe('map depth overlay', () => {
  test('parseDepthBbox accepts web mercator tiles and rejects junk', () => {
    assert.equal(parseDepthBbox(null), null);
    assert.equal(parseDepthBbox('0,0,1'), null);
    assert.equal(parseDepthBbox('1,2,3,not-a-number'), null);
    assert.equal(parseDepthBbox('10,10,5,20'), null);
    const ok = parseDepthBbox('-7907125.02, 5192157.00, -7906868.98, 5192413.04');
    assert.equal(ok, '-7907125.02,5192157,-7906868.98,5192413.04');
    assert.equal(parseDepthBbox('-2000000,2000000,2000000,9000000'), null);
  });

  test('proxied tile URLs include bbox placeholder and layer ids', () => {
    const origin = 'https://example.com';
    assert.match(depthNoaaTileUrl(origin), /^https:\/\/example\.com\/api\/depth\/noaa\?/);
    assert.match(depthNoaaTileUrl(origin), new RegExp(`LAYERS=${NOAA_WMS_DEPTH_LAYERS}(?![0-9])`));
    assert.match(depthNoaaTileUrl(origin), /BBOX=\{bbox-epsg-3857\}/);
    assert.match(depthNhLakeLinesTileUrl(origin), /layers=show:0/);
    assert.match(depthNhLakeFillsTileUrl(origin), /layers=show:1/);
    assert.match(depthNhLakeLinesTileUrl(origin), /bbox=\{bbox-epsg-3857\}/);
  });

  test('VCGI tile template uses ArcGIS row/col order', () => {
    assert.match(VCGI_BATHY_TILES, /tile\/\{z\}\/\{y\}\/\{x\}\.pbf$/);
  });

  test('depth note links are https landing pages', () => {
    for (const url of Object.values(DEPTH_NOTE_LINKS)) {
      assert.match(url, /^https:\/\//);
    }
    assert.match(DEPTH_NOTE_LINKS.vt, /d78e581061df41ff848bf46c920607ac/);
  });

  test('depth layer ids are stable for stacking', () => {
    assert.equal(DEPTH_LAYER_IDS.size, 5, 'includes legacy vt points id for cleanup');
    for (const id of DEPTH_LAYER_IDS) assert.match(id, /^bannquet-depth-/);
  });
});