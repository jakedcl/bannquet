import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findWebcam,
  webcams,
  webcamsForPlace,
  webcamsForStation,
  webcamPagePath,
} from '@/lib/mountain-weather/webcams';

test('every webcam has a unique id and a valid page path', () => {
  const ids = webcams().map((w) => w.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const webcam of webcams()) {
    assert.match(webcamPagePath(webcam.id), /^\/weather\/webcams\//);
    assert.match(webcam.viewUrl, /^https:\/\//);
    if (webcam.presentation === 'embed-mp4') assert.ok(webcam.embedUrl || webcam.sourceId, webcam.id);
  }
});

test('Whiteface timelapse is linked to WFMS and the four Adirondack places', () => {
  const cam = findWebcam('whiteface-summit-timelapse');
  assert.ok(cam);
  assert.equal(cam?.presentation, 'embed-mp4');
  assert.deepEqual(cam?.stationIds, ['WFMS']);
  assert.deepEqual(new Set(cam?.placeIds), new Set(['whiteface-mountain', 'mount-marcy', 'algonquin-peak', 'mount-colden']));
  assert.equal(webcamsForPlace('mount-marcy').length, 1);
  assert.equal(webcamsForStation('WFMS').length, 1);
});

test('Sugarbush stake cameras are manual link-only webcams, not stations', () => {
  const summit = findWebcam('sugarbush-summit-stake');
  const mid = findWebcam('sugarbush-mid-stake');
  assert.equal(summit?.kind, 'manual');
  assert.equal(mid?.presentation, 'link');
  assert.equal(webcamsForStation('SB-SUMMIT-STAKE').length, 0);
});