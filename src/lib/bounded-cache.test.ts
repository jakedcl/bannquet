import assert from 'node:assert/strict';
import test from 'node:test';
import { savedTooLongAgo } from '@/lib/bounded-cache';

test('a saved reading is too old only past its limit; an unknown time is not judged', () => {
  const now = 10_000_000;
  assert.equal(savedTooLongAgo(now - 3_601_000, 3600, now), true);
  assert.equal(savedTooLongAgo(now - 3_599_000, 3600, now), false);
  assert.equal(savedTooLongAgo(undefined, 3600, now), false);
});
