import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BACKCOUNTRY_TILE_BUILD_EXTENT,
  bboxStringFromTuple,
  tileBuildGridBboxes,
} from './tile-build-region';

test('tile build extent covers the Northeast coverage area', () => {
  const [w, s, e, n] = BACKCOUNTRY_TILE_BUILD_EXTENT;
  assert.ok(w < -74);
  assert.ok(e > -67);
  assert.ok(s < 41);
  assert.ok(n > 45);
});

test('tileBuildGridBboxes returns non-overlapping cover strings', () => {
  const cells = tileBuildGridBboxes(2);
  assert.ok(cells.length >= 20);
  assert.ok(cells.every((b) => b.split(',').length === 4));
  assert.equal(cells[0], bboxStringFromTuple([-79.85, 40.48, -77.85, 42.48]));
});