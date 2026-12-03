import assert from 'node:assert/strict';
import test from 'node:test';
import { createLoadLimit, mapPool } from '@/lib/mountain-weather/load-pool';

const tick = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test('load limit never runs more than its cap at once, across separate callers', async () => {
  const slot = createLoadLimit(3);
  let running = 0;
  let peak = 0;
  const read = (ms: number) =>
    slot(async () => {
      running += 1;
      peak = Math.max(peak, running);
      await tick(ms);
      running -= 1;
      return ms;
    });
  // Two pools of 4 plus loose reads: unbounded this would be 10 at once.
  const results = await Promise.all([
    mapPool([5, 1, 4, 2, 3, 1], 4, read),
    mapPool([2, 2, 2, 2], 4, read),
    read(1),
    read(3),
  ]);
  assert.equal(peak, 3);
  assert.equal(running, 0);
  assert.deepEqual(results[0], [5, 1, 4, 2, 3, 1]);
  assert.deepEqual(results[1], [2, 2, 2, 2]);
});

test('load limit frees the slot when a read throws', async () => {
  const slot = createLoadLimit(1);
  await assert.rejects(slot(async () => { throw new Error('boom'); }));
  assert.equal(await slot(async () => 'next'), 'next');
});

test('mapPool keeps item order and handles an empty list', async () => {
  assert.deepEqual(await mapPool([], 4, async (x: number) => x), []);
  assert.deepEqual(await mapPool([3, 1, 2], 2, async (x) => { await tick(x); return x * 10; }), [30, 10, 20]);
});
