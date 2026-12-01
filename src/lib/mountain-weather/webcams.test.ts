import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findWebcam,
  webcamOperatorUrls,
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

test('operator URL list matches one view URL per webcam plus embed URLs', () => {
  const rows = webcamOperatorUrls();
  const views = rows.filter((r) => r.role === 'view');
  assert.equal(views.length, webcams().length);
});

test('Mount Washington Observatory links to the webcam index, not the dead todays-summit-conditions slug', () => {
  for (const webcam of webcams()) {
    assert.doesNotMatch(webcam.viewUrl, /todays-summit-conditions/);
  }
  const index = findWebcam('mwo-webcam-index');
  assert.equal(index?.viewUrl, 'https://mountwashington.org/webcams/');
  assert.equal(webcams().filter((w) => w.id.startsWith('mwo-')).length, 11);
  assert.equal(webcamsForPlace('mount-washington').length, 5);
  assert.ok(webcamsForStation('SUMT').length >= 4);
});

test('Sugarbush stake cameras are manual link-only webcams, not stations', () => {
  const summit = findWebcam('sugarbush-summit-stake');
  const mid = findWebcam('sugarbush-mid-stake');
  assert.equal(summit?.kind, 'manual');
  assert.equal(mid?.presentation, 'link');
  assert.equal(webcamsForStation('SB-SUMMIT-STAKE').length, 0);
});