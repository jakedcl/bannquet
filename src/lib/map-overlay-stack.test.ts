import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  fishingMarkersAboveBasemapDecor,
  isBasemapDecorLayer,
  sortFishingLayerIds,
} from './map-overlay-stack';
import { gisLayerId } from './map-layers/fishing-meta';
function layer(id: string, type: string, source?: string) {
  return { id, type, source };
}

describe('fishing marker layer stack', () => {
  test('sorts point markers above lines and fills', () => {
    const ids = sortFishingLayerIds([
      gisLayerId('trout_stream'),
      gisLayerId('tide_station'),
      gisLayerId('coastal_access'),
      `${gisLayerId('fish_consumption_advisory')}-fill`,
    ]);
    assert.equal(ids.at(-1), gisLayerId('tide_station'));
    assert.ok(ids.indexOf(gisLayerId('trout_stream')) < ids.indexOf(gisLayerId('tide_station')));
  });

  test('flags OSM water and hybrid shoreline decor', () => {
    assert.ok(isBasemapDecorLayer(layer('water', 'fill', 'openmaptiles')));
    assert.ok(isBasemapDecorLayer(layer('bannquet-hybrid-osm-waterway_river', 'line', 'openmaptiles')));
    assert.ok(isBasemapDecorLayer(layer('water_name_point_label', 'symbol', 'openmaptiles')));
    assert.ok(!isBasemapDecorLayer(layer('explore-route-casing', 'line', 'explore-routes')));
    assert.ok(!isBasemapDecorLayer(layer('bannquet-fishing-tide-station', 'circle', 'bannquet-fishing-gis-src-tide-station')));
  });

  test('fishing markers must render above basemap shoreline decor', () => {
    const below = [
      'background',
      'water',
      'bannquet-topo-usa',
      'bannquet-hybrid-osm-waterway_river',
      'bannquet-hybrid-osm-water_name_line_label',
      'explore-route-casing',
      'explore-route-line',
      gisLayerId('tide_station'),
      'explore-pin-hit',
      'explore-pin-dot',
    ];
    assert.ok(fishingMarkersAboveBasemapDecor(below));

    const regression = [
      'background',
      'water',
      gisLayerId('tide_station'),
      'bannquet-hybrid-osm-waterway_river',
      'explore-pin-hit',
    ];
    assert.equal(fishingMarkersAboveBasemapDecor(regression), false);
  });
});