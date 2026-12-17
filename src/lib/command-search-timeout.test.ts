import assert from 'node:assert/strict';
import test from 'node:test';
import { withCommandSearchTimeout } from './command-search-timeout';

test('withCommandSearchTimeout returns fallback when work exceeds the limit', async () => {
  const value = await withCommandSearchTimeout(
    'slow',
    new Promise<string>((resolve) => {
      setTimeout(() => resolve('late'), 200);
    }),
    'fallback',
    25,
  );
  assert.equal(value, 'fallback');
});

test('withCommandSearchTimeout returns the resolved value when work finishes in time', async () => {
  const value = await withCommandSearchTimeout(
    'fast',
    Promise.resolve('ok'),
    'fallback',
    500,
  );
  assert.equal(value, 'ok');
});

test('withCommandSearchTimeout returns fallback on rejection', async () => {
  const value = await withCommandSearchTimeout(
    'fail',
    Promise.reject(new Error('nope')),
    [],
    500,
  );
  assert.deepEqual(value, []);
});