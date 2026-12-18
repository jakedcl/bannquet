import assert from 'node:assert/strict';
import test from 'node:test';
import { ftypeIsFresh, ftypeIsSaline, salinityFromNhdHits } from '@/lib/fishing/nhd-water-salinity';

test('NHD FType salinity helpers distinguish lake from estuary labels', () => {
  assert.equal(ftypeIsFresh('Lake/Pond'), true);
  assert.equal(ftypeIsFresh('Reservoir'), true);
  assert.equal(ftypeIsFresh('SwampMarsh'), true);
  assert.equal(ftypeIsSaline('Estuary'), true);
  assert.equal(ftypeIsSaline('Bay/Inlet'), true);
  assert.equal(ftypeIsSaline('Sea/Ocean'), true);
  assert.equal(ftypeIsFresh('Stream/River'), false);
  assert.equal(ftypeIsSaline('Stream/River'), false);
});

test('salinityFromNhdHits prefers saline waterbody over freshwater flow', () => {
  const fresh = salinityFromNhdHits([
    { layerId: 10, ftype: 'Lake/Pond', fcode: null, name: null },
  ]);
  assert.equal(fresh.salinity, 'freshwater');

  const salt = salinityFromNhdHits([
    { layerId: 10, ftype: 'Estuary', fcode: null, name: null },
  ]);
  assert.equal(salt.salinity, 'saltwater');
});