import assert from 'node:assert/strict';
import test from 'node:test';
import { tileIntersectsUsgsBounds } from './usgs-raster-request';

test('USGS imagery tiles are not requested for Scotland', () => {
  assert.equal(tileIntersectsUsgsBounds(14, 5105, 8046), false);
});

test('USGS imagery tiles still load for the Adirondacks', () => {
  assert.equal(tileIntersectsUsgsBounds(14, 5950, 4827), true);
});