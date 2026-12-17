import test from 'node:test';
import assert from 'node:assert/strict';
import { placeMapPopupDetailLines, popupWindLine } from '@/lib/mountain-weather/popup-condition-lines';

test('popupWindLine does not add a second Wind prefix', () => {
  assert.equal(popupWindLine('Wind up to 12 mph'), 'Wind up to 12 mph');
  assert.equal(popupWindLine('  '), null);
});

test('placeMapPopupDetailLines keeps wind text as-is', () => {
  const lines = placeMapPopupDetailLines({
    phrase: 'Now 34°',
    tempF: 34,
    wind: 'Wind up to 18 mph, gusts to 25',
    alert: null,
  });
  assert.deepEqual(lines, ['Now 34°', 'Wind up to 18 mph, gusts to 25']);
});