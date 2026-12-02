import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DERIVED_NEAR_MAX_MI,
  derivedNearPlaceName,
  nearCatalogPoints,
  pinSourceBucket,
  pinSourceFacetLabel,
} from './pin-derived-near';

test('derivedNearPlaceName picks the closest catalog point within range', () => {
  const catalog = [
    { name: 'Mount Marcy', lat: 44.112, lng: -73.923 },
    { name: 'Algonquin Peak', lat: 44.182, lng: -73.952 },
  ];
  assert.equal(derivedNearPlaceName(44.113, -73.924, catalog), 'Mount Marcy');
  assert.equal(derivedNearPlaceName(44.18, -73.95, catalog), 'Algonquin Peak');
});

test('derivedNearPlaceName returns null when nothing is within the radius', () => {
  const catalog = [{ name: 'Mount Marcy', lat: 44.112, lng: -73.923 }];
  assert.equal(derivedNearPlaceName(40.7, -74.0, catalog), null);
});

test('nearCatalogPoints includes peaks and weather places', () => {
  const catalog = nearCatalogPoints();
  assert.ok(catalog.length > 100);
  assert.ok(catalog.some((p) => p.name === 'Mount Marcy'));
});

test('pin source bucket and labels', () => {
  assert.equal(pinSourceBucket(null), 'member');
  assert.equal(pinSourceBucket(''), 'member');
  assert.equal(pinSourceBucket('adk-import'), 'imported');
  assert.equal(pinSourceFacetLabel('imported'), 'Imported');
  assert.equal(pinSourceFacetLabel('member'), 'Member-made');
});

test('radius constant is sensible', () => {
  assert.equal(DERIVED_NEAR_MAX_MI, 10);
});