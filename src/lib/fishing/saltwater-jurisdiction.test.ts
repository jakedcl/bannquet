import assert from 'node:assert/strict';
import test from 'node:test';
import { jurisdictionForPlace, isNyJurisdiction, officialSaltwaterRulesLinks } from '@/lib/fishing/saltwater-jurisdiction';
import { resolveSaltwaterPlace } from '@/lib/fishing/saltwater-place';

test('jurisdiction follows the NOAA catalog state on the place', () => {
  assert.equal(jurisdictionForPlace(resolveSaltwaterPlace('great-kills')), 'ny');
  assert.equal(jurisdictionForPlace(resolveSaltwaterPlace('8531680')), 'nj');
  assert.equal(jurisdictionForPlace(resolveSaltwaterPlace('8418150')), 'me');
  assert.ok(isNyJurisdiction('ny'));
  assert.ok(!isNyJurisdiction('nj'));
});

test('non-NY jurisdictions get link-only regulation cards', () => {
  const links = officialSaltwaterRulesLinks('ct');
  assert.equal(links.length, 1);
  assert.match(links[0].href, /^https:\/\//);
});