import assert from 'node:assert/strict';
import test from 'node:test';
import { MAP_ZOOM, zoomNoticeText } from './map-zoom';
import { BACKCOUNTRY_POINT_MIN_ZOOM, BACKCOUNTRY_TRAIL_MIN_ZOOM } from './layers/backcountry-meta';
import { FISHING_LINE_MIN_ZOOM, FISHING_POINT_MIN_ZOOM } from './layers/fishing-meta';

const copy = { pointsHint: 'points', linesHint: (n: number) => `lines ${n}` };

test('zoomNoticeText follows the shared tiers', () => {
  assert.equal(zoomNoticeText(MAP_ZOOM.points - 1, copy), 'points');
  assert.equal(zoomNoticeText(MAP_ZOOM.points, copy), `lines ${MAP_ZOOM.lines}`);
  assert.equal(zoomNoticeText(MAP_ZOOM.lines, copy), null);
});

test('fishing and backcountry use the shared zoom tiers', () => {
  assert.equal(BACKCOUNTRY_POINT_MIN_ZOOM, MAP_ZOOM.points);
  assert.equal(BACKCOUNTRY_TRAIL_MIN_ZOOM, MAP_ZOOM.lines);
  assert.equal(FISHING_POINT_MIN_ZOOM, MAP_ZOOM.points);
  assert.equal(FISHING_LINE_MIN_ZOOM, MAP_ZOOM.lines);
});
