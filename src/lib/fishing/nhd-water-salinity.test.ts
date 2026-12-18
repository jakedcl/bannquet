import assert from 'node:assert/strict';
import test from 'node:test';

// Mirror production FType rules (unit-tested without calling USGS).

function ftypeIsSaline(ftype: string): boolean {
  const key = ftype.toLowerCase().replace(/\s+/g, '');
  return (
    key.includes('estuary')
    || key.includes('bay/inlet')
    || key.includes('bayinlet')
    || key.includes('sea/ocean')
    || key.includes('seaocean')
    || key.includes('harbor')
    || key.includes('coastal')
  );
}

function ftypeIsFresh(ftype: string): boolean {
  const key = ftype.toLowerCase().replace(/\s+/g, '');
  return (
    key.includes('lake/pond')
    || key.includes('lakepond')
    || key.includes('reservoir')
    || key.includes('playa')
    || key.includes('swampmarsh')
    || key.includes('glacier')
  );
}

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