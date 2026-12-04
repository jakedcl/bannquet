import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findWebcam,
  webcamOperatorUrls,
  webcams,
  webcamsForPlace,
  webcamsForStation,
  webcamPagePath,
  webcamMayHaveStillImage,
  webcamStillImageUrl,
} from '@/lib/mountain-weather/webcams';

test('every webcam has a unique id and a valid page path', () => {
  const ids = webcams().map((w) => w.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const webcam of webcams()) {
    assert.match(webcamPagePath(webcam.id), /^\/weather\/webcams\//);
    assert.match(webcam.viewUrl, /^https:\/\//);
    if (webcam.presentation === 'embed-mp4' || webcam.presentation === 'embed-image') {
      assert.ok(webcam.embedUrl || webcam.sourceId, webcam.id);
    }
    if (webcam.presentation === 'embed-iframe') assert.ok(webcam.embedUrl, webcam.id);
  }
});

test('Whiteface timelapse is linked to WFMS and the four Adirondack places', () => {
  const cam = findWebcam('whiteface-summit-timelapse');
  assert.ok(cam);
  assert.equal(cam?.presentation, 'embed-mp4');
  assert.deepEqual(cam?.stationIds, ['WFMS']);
  assert.deepEqual(new Set(cam?.placeIds), new Set(['whiteface-mountain', 'mount-marcy', 'algonquin-peak', 'mount-colden']));
  assert.ok(webcamsForPlace('mount-marcy').length >= 1);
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
  assert.equal(webcamsForPlace('mount-washington').length, 9);
  assert.ok(webcamsForPlace('mount-washington').some((w) => w.id === 'mwo-cog-waumbek-down'));
  assert.ok(webcamsForPlace('mount-washington').some((w) => w.id === 'mwo-cog-waumbek-up'));
  assert.ok(webcamsForPlace('mount-washington').some((w) => w.id === 'mwo-bretton-woods'));
  assert.ok(webcamsForStation('SUMT').length >= 4);
});

test('NYS Mesonet mountain site cameras embed latest stills', () => {
  const wfmb = findWebcam('nysm-wfmb-cam');
  assert.equal(wfmb?.presentation, 'embed-image');
  assert.equal(wfmb?.sourceId, 'nysm-cam:WFMB');
  assert.equal(webcamsForStation('WFMB').length, 1);
  assert.ok(webcamsForPlace('whiteface-mountain').some((w) => w.id === 'nysm-wfmb-cam'));
});

test('Sugarbush stake cameras are manual link-only webcams, not stations', () => {
  const summit = findWebcam('sugarbush-summit-stake');
  const mid = findWebcam('sugarbush-mid-stake');
  assert.equal(summit?.kind, 'manual');
  assert.equal(mid?.presentation, 'link');
  assert.equal(webcamsForStation('SB-SUMMIT-STAKE').length, 0);
});
test('only NYS Mesonet still cameras can supply a thumbnail image', () => {
  const stills = webcams().filter(webcamMayHaveStillImage).map((w) => w.id).sort();
  assert.deepEqual(stills, ['nysm-lkpl-cam', 'nysm-newc-cam', 'nysm-tupp-cam', 'nysm-wfmb-cam']);
});

test('iframe, link, and timelapse cameras have no still URL', async () => {
  const samples = [
    findWebcam('mwo-observation-deck'),
    findWebcam('mwo-west-view'),
    findWebcam('whiteface-summit-timelapse'),
    findWebcam('sugarbush-summit-stake'),
  ];
  for (const webcam of samples) {
    assert.ok(webcam, 'sample webcam');
    assert.equal(webcamMayHaveStillImage(webcam), false);
    assert.equal(await webcamStillImageUrl(webcam), null);
  }
});
