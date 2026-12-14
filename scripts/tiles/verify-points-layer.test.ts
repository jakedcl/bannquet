import assert from 'node:assert/strict';
import test from 'node:test';
import { assertPointsLayer, pointsPerZoom, type TileStat } from './verify-points-layer';

const tile = (zoom: number, points: number): TileStat => ({
  zoom,
  layers: {
    bcpoints: { points, lines: 0, polygons: 0 },
    bclines: { points: 0, lines: 5, polygons: 0 },
  },
});

test('sums points per zoom across tiles', () => {
  const byZoom = pointsPerZoom([tile(0, 10), tile(1, 6), tile(1, 4)]);
  assert.equal(byZoom.get(0), 10);
  assert.equal(byZoom.get(1), 10);
});

test('accepts a file with every point at every zoom (edge buffers may repeat points)', () => {
  assertPointsLayer([tile(0, 10), tile(1, 10), tile(2, 12)], 10);
});

test('fails when the points layer is missing, as in the \":r1\" file-name bug', () => {
  const noPoints: TileStat[] = [0, 1, 2].map((zoom) => ({
    zoom,
    layers: { bclines: { points: 0, lines: 5, polygons: 0 } },
  }));
  assert.throws(() => assertPointsLayer(noPoints, 10), /incomplete/);
});

test('fails when low zooms drop points', () => {
  assert.throws(() => assertPointsLayer([tile(0, 4), tile(1, 10)], 10), /zoom 0/);
});

test('fails when no points were fetched', () => {
  assert.throws(() => assertPointsLayer([tile(0, 0)], 0), /No points/);
});
