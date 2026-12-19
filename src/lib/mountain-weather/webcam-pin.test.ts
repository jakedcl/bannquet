import assert from 'node:assert/strict';
import test from 'node:test';
import { webcamsFromFiles } from './webcams-from-files';

test('every webcam is linked or explicitly catalog-only (no hub viewers)', () => {
  const unpinned = webcamsFromFiles().filter(
    (w) =>
      w.dynamic === false &&
      !w.catalogOnly &&
      (w.placeIds?.length ?? 0) === 0 &&
      (w.stationIds?.length ?? 0) === 0,
  );
  assert.deepEqual(
    unpinned.map((w) => w.id),
    [],
    `unpinned: ${unpinned.map((w) => w.id).join(', ')}`,
  );
});