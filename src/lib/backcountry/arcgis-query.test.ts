import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { backcountryZoomBucket, geometryPrecisionForZoom, halfPixelDegrees } from './arcgis-query';

describe('arcgis query tuning', () => {
  test('zoom buckets cap at 14', () => {
    assert.equal(backcountryZoomBucket(11), 10);
    assert.equal(backcountryZoomBucket(13.4), 12);
    assert.equal(backcountryZoomBucket(14), 14);
    assert.equal(backcountryZoomBucket(16), 14);
  });

  test('no generalization at z14+', () => {
    assert.equal(halfPixelDegrees(14, 44), 0);
    assert.ok(halfPixelDegrees(11, 44) > 0);
  });

  test('geometry precision steps with bucket', () => {
    assert.equal(geometryPrecisionForZoom(8), 5);
    assert.equal(geometryPrecisionForZoom(11), 6);
    assert.equal(geometryPrecisionForZoom(15), 7);
  });
});