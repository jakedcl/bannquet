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

test('search shows a river place by its river name, not its lead gauge', () => {
  const row = (id: string, name: string, kind: CatalogItem['kind'], site: string): CatalogItem => ({
    id, slug: site, kind, name, region: 'Catskills', state: 'ny', lat: 1, lng: 2, elevationFt: null, tags: [],
    href: `/fishing/${site}`, mapHref: null, sourceId: site, where: 'water', meta: {}, searchText: 'esopus',
  });
  const out = catalogToCommandItemsDeduped([
    row('river_gauge:01362500', 'Esopus Creek at Coldbrook', 'river_gauge', '01362500'),
    row('river_gauge:01362200', 'Esopus Creek at Allaben', 'river_gauge', '01362200'),
    row('place:fw-01362500', 'Esopus Creek', 'freshwater_spot', '01362500'),
  ]);
  assert.deepEqual(out.map((item) => item.title), ['Esopus Creek at Allaben', 'Esopus Creek']);
});
