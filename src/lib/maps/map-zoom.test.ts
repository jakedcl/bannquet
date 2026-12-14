import assert from 'node:assert/strict';
import test from 'node:test';
import { MAP_ZOOM, zoomNoticeText } from './map-zoom';
import { BACKCOUNTRY_POINT_MIN_ZOOM, BACKCOUNTRY_TRAIL_MIN_ZOOM } from './layers/backcountry-meta';
import { FISHING_KIND_MIN_ZOOM, FISHING_LINE_MIN_ZOOM, FISHING_POINT_MIN_ZOOM } from './layers/fishing-meta';

test('the notice only shows while trails and lines are not loaded yet', () => {
  const hint = (n: number) => `level ${n}`;
  assert.equal(zoomNoticeText(MAP_ZOOM.linesLoadZoom - 1, hint), `level ${MAP_ZOOM.linesLoadZoom}`);
  assert.equal(zoomNoticeText(MAP_ZOOM.linesLoadZoom, hint), null);
});

test('no layer is hidden by zoom', () => {
  for (const zoom of [
    BACKCOUNTRY_POINT_MIN_ZOOM,
    BACKCOUNTRY_TRAIL_MIN_ZOOM,
    FISHING_POINT_MIN_ZOOM,
    FISHING_LINE_MIN_ZOOM,
  ]) {
    assert.equal(zoom, 0);
  }
  assert.deepEqual(FISHING_KIND_MIN_ZOOM, {});
});
