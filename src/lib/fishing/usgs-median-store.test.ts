import assert from 'node:assert/strict';
import test from 'node:test';
import { pickSiteMedians } from '@/lib/fishing/usgs-median-store';

test('pickSiteMedians keeps only requested sites with finite values', () => {
  const stored = { a: 100, b: 200, c: Number.NaN as unknown as number, d: 5 };
  assert.deepEqual(pickSiteMedians(stored, ['a', 'b', 'z', 'd']), { a: 100, b: 200, d: 5 });
});

test('pickSiteMedians on an empty store returns {}', () => {
  assert.deepEqual(pickSiteMedians({}, ['01362500']), {});
});