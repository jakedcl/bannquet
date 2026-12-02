import assert from 'node:assert/strict';
import test from 'node:test';
import {
  coerceMapBaseMode,
  isMapBaseMode,
  rasterBasemapForLayers,
} from './map-base-mode';

test('coerceMapBaseMode keeps outdoor ids only', () => {
  assert.equal(coerceMapBaseMode('hybrid'), 'hybrid');
  assert.equal(coerceMapBaseMode('fishing'), 'topo');
  assert.equal(coerceMapBaseMode(null, 'satellite'), 'satellite');
});

test('rasterBasemapForLayers uses base mode on fishing profile', () => {
  assert.equal(rasterBasemapForLayers('fishing', 'satellite'), 'satellite');
  assert.equal(rasterBasemapForLayers('topo', 'topo'), 'topo');
});

test('isMapBaseMode', () => {
  assert.equal(isMapBaseMode('topo'), true);
  assert.equal(isMapBaseMode('fishing'), false);
});