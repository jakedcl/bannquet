import assert from 'node:assert/strict';
import test from 'node:test';
import { webcams } from './webcam-registry';

test('every webcam is pinned to a place or station (no hub viewers)', () => {
  const unpinned = webcams().filter(
    (w) =>
      w.dynamic === false &&
      (w.placeIds?.length ?? 0) === 0 &&
      (w.stationIds?.length ?? 0) === 0,
  );
  assert.deepEqual(
    unpinned.map((w) => w.id),
    [],
    `unpinned: ${unpinned.map((w) => w.id).join(', ')}`,
  );
});