import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { parseBackcountryBbox } from './parse-bbox';

describe('parseBackcountryBbox', () => {
  test('accepts WGS84 envelopes', () => {
    assert.deepEqual(parseBackcountryBbox('-74.25,44.05,-73.75,44.35'), [-74.25, 44.05, -73.75, 44.35]);
  });

  test('rejects huge spans', () => {
    assert.equal(parseBackcountryBbox('-80,40,-60,45'), null);
  });
});