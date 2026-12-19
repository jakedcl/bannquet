import assert from 'node:assert/strict';
import test from 'node:test';
import { catalogToCommandItemsDeduped, tideStationCanonId } from '@/lib/catalog/tide-command';
import type { CatalogItem } from '@/lib/catalog/types';

test('tideStationCanonId maps slug duplicates to NOAA id', () => {
  assert.equal(tideStationCanonId('/fishing/saltwater/station/eastport', null), '8410140');
  assert.equal(tideStationCanonId('/fishing/saltwater/station/8410140', null), '8410140');
});

test('catalogToCommandItemsDeduped keeps one row per NOAA station with numeric href', () => {
  const eastport = (href: string, id: string): CatalogItem => ({
    id,
    slug: 'eastport',
    kind: 'tide_station',
    name: 'Eastport',
    region: 'ME',
    state: 'me',
    lat: 1,
    lng: 2,
    elevationFt: null,
    tags: [],
    href,
    mapHref: null,
    sourceId: '8410140',
    where: 'water',
    meta: {},
    searchText: 'eastport',
  });
  const out = catalogToCommandItemsDeduped([
    eastport('/fishing/saltwater/station/eastport', 'tide_station:eastport'),
    eastport('/fishing/saltwater/station/8410140', 'tide_station:coops-8410140'),
  ]);
  assert.equal(out.length, 1);
  assert.equal(out[0]?.href, '/fishing/saltwater/station/8410140');
});