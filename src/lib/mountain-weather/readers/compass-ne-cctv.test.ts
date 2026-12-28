import assert from 'node:assert/strict';
import test from 'node:test';
import { compassTimestampToIso, parseCompassCctvRef } from '@/lib/mountain-weather/readers/compass-ne-cctv';

test('parseCompassCctvRef reads network and camera id with spaces', () => {
  assert.deepEqual(parseCompassCctvRef('compass-cctv:Vermont:VT-108 Stowe'), {
    network: 'Vermont',
    cameraId: 'VT-108 Stowe',
  });
  assert.equal(parseCompassCctvRef('compass-cctv:Bad:Cam'), null);
  assert.equal(parseCompassCctvRef('nysm-cam:ALP'), null);
});

test('parseCompassCctvRef accepts NewHampshire and Maine', () => {
  assert.deepEqual(parseCompassCctvRef('compass-cctv:NewHampshire:93 S 117.6 CCTV AX 1'), {
    network: 'NewHampshire',
    cameraId: '93 S 117.6 CCTV AX 1',
  });
  assert.deepEqual(parseCompassCctvRef('compass-cctv:Maine:RT 26 Mile 51 NB (Paris)'), {
    network: 'Maine',
    cameraId: 'RT 26 Mile 51 NB (Paris)',
  });
});
test('a camera time is a Northeast clock time, winter and summer', () => {
  assert.equal(compassTimestampToIso('2026:12:27:21:49:05'), '2026-12-28T02:49:05.000Z');
  assert.equal(compassTimestampToIso('2026:07:01:08:00:00'), '2026-07-01T12:00:00.000Z');
});
