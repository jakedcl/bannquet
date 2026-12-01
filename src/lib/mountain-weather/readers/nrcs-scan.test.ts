import assert from 'node:assert/strict';
import test from 'node:test';
import { nohrscIdsReplacedByScan } from '@/lib/mountain-weather/readers/nrcs-scan';

test('SCAN Mansfield replaces NOHRSC MMSV1 duplicate', () => {
  const dupes = nohrscIdsReplacedByScan();
  assert.ok(dupes.has('MMSV1'));
});