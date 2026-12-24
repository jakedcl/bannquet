import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { before, test } from 'node:test';
import { relatedLinks } from './related-links';
import { primeCatalogSlicesForTests } from './related-links-test-prime';
import { getRelatedLinksSlice, setRelatedLinksSlice } from './related-links-slice';

// Mount Marcy's summit.
const MARCY = { lat: 44.1128, lng: -73.9237 };

before(async () => {
  await primeCatalogSlicesForTests();
});

test('related links read the catalog slice, not git place or challenge files', () => {
  const source = readFileSync(resolve(import.meta.dirname, 'related-links.ts'), 'utf8');
  const catalog = readFileSync(resolve(import.meta.dirname, 'related-links-catalog.server.ts'), 'utf8');
  assert.equal(source.includes('FromFiles'), false);
  assert.equal(source.includes('places.json'), false);
  assert.equal(catalog.includes('loadCatalogItems('), false);
  assert.equal(catalog.includes('FromFiles'), false);
});

test('a point on a mountain links to the unified mountain page', () => {
  const links = relatedLinks({ ...MARCY });
  assert.ok(links.some((l) => l.kind === 'mountain' && l.label.includes('Mount Marcy')));
  assert.ok(links.some((l) => l.href === '/places/mount-marcy'));
  assert.equal(links.filter((l) => l.href === '/places/mount-marcy').length, 1);
});

test('its own page comes first and exclude only skips matching derived links', () => {
  const self = { label: 'Open station', href: '/weather/stations/x' };
  const links = relatedLinks({ ...MARCY, self, exclude: [self.href] });
  assert.equal(links[0].href, self.href);
  assert.equal(links.filter((l) => l.href === self.href).length, 1);
  const withSelf = relatedLinks({ ...MARCY, self });
  assert.equal(withSelf[0].href, self.href);
});

test('other maps are offered as spot links', () => {
  const links = relatedLinks({ ...MARCY, alsoOn: ['fishing', 'community'] });
  const maps = links.filter((l) => l.kind === 'map');
  assert.equal(maps.length, 2);
  assert.ok(maps[0].href.startsWith('/map/fishing?lat='));
});

test('far from anything gives only what was asked for', () => {
  const links = relatedLinks({ lat: 40, lng: -100 });
  assert.equal(links.length, 0);
});

test('a wider radius finds a forecast and peak that the pin default misses', () => {
  // Long Lake, NY: no mountain forecast within 3 km, but one within 15 miles.
  const near = relatedLinks({ lat: 43.97, lng: -74.42 });
  const wide = relatedLinks({ lat: 43.97, lng: -74.42, radiusM: 24_140 });
  assert.ok(wide.length > near.length);
  assert.ok(wide.some((link) => link.kind === 'mountain'));
});

test('a missing catalog slice skips derived mountain and peak links', () => {
  const previous = getRelatedLinksSlice();
  setRelatedLinksSlice(null);
  try {
    const links = relatedLinks({ ...MARCY, self: { label: 'Open pin', href: '/pins/x' } });
    assert.deepEqual(links, [{ kind: 'page', label: 'Open pin', href: '/pins/x' }]);
  } finally {
    setRelatedLinksSlice(previous);
  }
});
