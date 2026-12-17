import assert from 'node:assert/strict';
import test from 'node:test';
import { isDrawableNwsZoneId, isNortheastAlertUgc, nwsZoneApiPath } from './nws-alert-zones';

test('Northeast alerts include marine LOZ/LEZ/ANZ UGC codes', () => {
  assert.equal(isNortheastAlertUgc('NYZ125'), true);
  assert.equal(isNortheastAlertUgc('ANZ235'), true);
  assert.equal(isNortheastAlertUgc('LOZ043'), true);
  assert.equal(isNortheastAlertUgc('LEZ123'), true);
  assert.equal(isNortheastAlertUgc('CAZ000'), false);
});

test('marine zones use the marine geometry API path', () => {
  assert.equal(isDrawableNwsZoneId('ANZ235'), true);
  assert.match(nwsZoneApiPath('ANZ235'), /\/zones\/marine\/ANZ235$/);
  assert.match(nwsZoneApiPath('NYZ125'), /\/zones\/forecast\/NYZ125$/);
});