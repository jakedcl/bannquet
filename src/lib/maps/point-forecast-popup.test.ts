import assert from 'node:assert/strict';
import test from 'node:test';
import { windDetail } from './point-forecast-popup';

test('windDetail joins direction and speed', () => {
  assert.equal(windDetail('up to 15 mph', 'NW'), 'Wind NW up to 15 mph');
  assert.equal(windDetail('10 mph', null), 'Wind 10 mph');
  assert.equal(windDetail('', 'NW'), null);
});