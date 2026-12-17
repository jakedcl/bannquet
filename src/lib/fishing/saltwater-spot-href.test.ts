import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveSaltwaterSlugRedirect, saltwaterSpotHref } from '@/lib/fishing/saltwater-spot-href';

test('saltwater spot and slug redirects', () => {
  assert.equal(saltwaterSpotHref('shore-great-kills'), '/fishing/saltwater/place/shore-great-kills');
  assert.equal(resolveSaltwaterSlugRedirect('great-kills'), '/fishing/saltwater/place/shore-great-kills');
  assert.equal(resolveSaltwaterSlugRedirect('montauk'), '/fishing/saltwater/station/montauk');
  assert.equal(resolveSaltwaterSlugRedirect('south-beach'), '/fishing/saltwater/place/shore-great-kills');
  assert.equal(resolveSaltwaterSlugRedirect('not-a-spot'), null);
});