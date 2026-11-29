import assert from 'node:assert/strict';
import test from 'node:test';
import { HYBRID_OSM_LAYER_IDS, hybridUnderlayLayers, pickHybridOsmLayers } from './map-hybrid-layers';

const STYLE = {
  version: 8,
  layers: [
    { id: 'background', type: 'background' },
    { id: 'water', type: 'fill', source: 'openmaptiles' },
    { id: 'waterway_river', type: 'line', source: 'openmaptiles', paint: { 'line-color': '#00f' } },
    { id: 'road_motorway', type: 'line', source: 'openmaptiles' },
    { id: 'boundary_2', type: 'line', source: 'openmaptiles' },
    { id: 'highway-name-path', type: 'symbol', source: 'openmaptiles', layout: { 'text-field': 'x' } },
    { id: 'label_city', type: 'symbol', source: 'openmaptiles' },
  ],
};

test('hybrid underlay keeps only fill layers for fallback outside USGS', () => {
  const under = hybridUnderlayLayers(STYLE as never);
  assert.deepEqual(under.map((l) => l.id), ['background', 'water']);
});

test('hybrid picks trails and water labels but not motorways or boundaries', () => {
  const picked = pickHybridOsmLayers(STYLE as never);
  assert.equal(picked.some((l) => l.id === 'waterway_river'), true);
  assert.equal(picked.some((l) => l.id === 'highway-name-path'), true);
  assert.equal(picked.some((l) => l.id === 'road_motorway'), false);
  assert.equal(picked.some((l) => l.id === 'boundary_2'), false);
  assert.equal(HYBRID_OSM_LAYER_IDS.has('road_path_pedestrian'), true);
  const waterLine = picked.find((l) => l.id === 'waterway_river');
  const paint = waterLine?.paint as Record<string, unknown> | undefined;
  assert.match(String(paint?.['line-color']), /rgba/);
});