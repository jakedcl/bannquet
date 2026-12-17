import assert from 'node:assert/strict';
import test from 'node:test';
import {
  COOP_NOHRSC_COOP_IDS,
  isCoopNohrscMergedCoopId,
  isCoopNohrscMergedNohrscStationId,
  mergedCoopStationId,
} from './coop-nohrsc-merge';

test('twelve co-op / NOHRSC volunteer pairs are listed', () => {
  assert.equal(COOP_NOHRSC_COOP_IDS.length, 12);
  assert.equal(isCoopNohrscMergedCoopId('INDN6'), true);
  assert.equal(isCoopNohrscMergedNohrscStationId('INDN6'), true);
  assert.equal(mergedCoopStationId('INDN6'), 'COOP-INDN6');
  assert.equal(isCoopNohrscMergedCoopId('MMNV1'), false);
});