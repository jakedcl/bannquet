import assert from 'node:assert/strict';
import test from 'node:test';
import { mapPool } from '@/lib/map-pool';

test('mapPool keeps order and never exceeds the limit', async () => {
  let active = 0;
  let peak = 0;
  const out = await mapPool([5, 1, 4, 2, 3], 2, async (n) => {
    active += 1;
    peak = Math.max(peak, active);
    await new Promise((resolve) => setTimeout(resolve, n));
    active -= 1;
    return n * 10;
  });
  assert.deepEqual(out, [50, 10, 40, 20, 30]);
  assert.equal(peak, 2);
});
