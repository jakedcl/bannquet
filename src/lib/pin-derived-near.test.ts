import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DERIVED_CROSS_LINK_MAX_M,
  DERIVED_NEAR_MAX_MI,
  derivedCatalogLink,
  derivedNearPlaceName,
  derivedNearestWeatherPlace,
  nearCatalogPoints,
  peaksNearPoint,
  pinSourceBucket,
  pinSourceFacetLabel,
} from './pin-derived-near';
import { allPeaks } from '@/lib/challenges';
import { allMountainPlaces } from '@/lib/mountain-weather/places';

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

test('derivedCatalogLink returns href for the nearest catalog entry', () => {
  const marcy = allPeaks().find((p) => p.slug === 'adk46_marcy');
  assert.ok(marcy);
  const link = derivedCatalogLink(marcy!.lat, marcy!.lng, DERIVED_CROSS_LINK_MAX_M);
  assert.ok(link);
  assert.equal(link!.name, marcy!.name);
  assert.equal(link!.href, `/peaks/${marcy!.slug}`);
});

test('derivedNearestWeatherPlace finds Mount Marcy weather place at the summit', () => {
  const marcyPeak = allPeaks().find((p) => p.slug === 'adk46_marcy');
  const marcyPlace = allMountainPlaces().find((p) => p.id === 'mount-marcy');
  assert.ok(marcyPeak && marcyPlace);
  const link = derivedNearestWeatherPlace(marcyPeak!.lat, marcyPeak!.lng);
  assert.ok(link);
  assert.equal(link!.kind, 'place');
  assert.equal(link!.name, marcyPlace!.name);
  assert.ok(link!.href.includes('mount-marcy'));
});

test('peaksNearPoint lists co-located summits within the cross-link radius', () => {
  const marcy = allPeaks().find((p) => p.slug === 'adk46_marcy');
  assert.ok(marcy);
  const near = peaksNearPoint(marcy!.lat, marcy!.lng);
  assert.ok(near.some((p) => p.name === marcy!.name));
  assert.ok(near.every((p) => p.distanceM <= DERIVED_CROSS_LINK_MAX_M));
});