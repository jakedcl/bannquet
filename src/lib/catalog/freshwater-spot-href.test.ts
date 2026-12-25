import assert from 'node:assert/strict';
import test from 'node:test';
import {
  freshwaterSpotMapHref,
  freshwaterSpotOpenHref,
  isRetiredFreshwaterBoardHref,
} from '@/lib/catalog/freshwater-spot-href';
import { freshwaterCatalogHref } from '@/lib/catalog/freshwater-seed';
import { catalogRowToItem } from '@/lib/catalog/entry-row';
import type { FreshwaterRow } from '@/lib/fishing/freshwater-rows';

test('retired freshwater board hrefs are recognized', () => {
  assert.equal(isRetiredFreshwaterBoardHref('/fishing/freshwater?q=Silvermine+Lake'), true);
  assert.equal(isRetiredFreshwaterBoardHref('/fishing/freshwater'), true);
  assert.equal(isRetiredFreshwaterBoardHref('/fishing/01374500'), false);
});

test('GIS lake hrefs open the fishing map with the catalog id selected', () => {
  const href = freshwaterSpotMapHref('freshwater:lake-Orange-Silvermine Lake-192', 41.291328436, -74.054652102);
  assert.match(href, /^\/map\?/);
  assert.match(href, /preset=fish/);
  assert.match(href, /selected=freshwater/);
  assert.match(href, /lat=41.291328436/);
});

test('freshwater open href keeps gauge pages and sends board links to the map', () => {
  assert.equal(
    freshwaterSpotOpenHref({
      id: 'freshwater_spot:01374500',
      href: '/fishing/01374500',
      mapHref: '/map?lat=41&lng=-74&zoom=12&preset=fish',
      lat: 41,
      lng: -74,
    }),
    '/fishing/01374500',
  );
  const opened = freshwaterSpotOpenHref({
    id: 'freshwater:lake-Orange-Silvermine Lake-192',
    href: '/fishing/freshwater?state=ny&q=Silvermine+Lake',
    mapHref: '/map?lat=41.29&lng=-74.05&zoom=12&preset=fish&selected=freshwater%3Alake-Orange-Silvermine+Lake-192',
    lat: 41.29,
    lng: -74.05,
  });
  assert.equal(
    opened,
    '/map?lat=41.29&lng=-74.05&zoom=12&preset=fish&selected=freshwater%3Alake-Orange-Silvermine+Lake-192',
  );
});

test('stocking rows without coordinates still open the map with a unique selected id', () => {
  const href = freshwaterSpotOpenHref({
    id: 'freshwater:ny-stock-2025-Cayuga Lake-98',
    href: '/fishing/freshwater?state=ny&q=Cayuga+Lake',
    mapHref: null,
    lat: null,
    lng: null,
  });
  assert.equal(href, '/map?preset=fish&selected=freshwater%3Any-stock-2025-Cayuga+Lake-98');
});

test('catalog seed hrefs send GIS lakes to the map and keep gauge pages', () => {
  const lake = {
    id: 'lake-Orange-Silvermine Lake-192',
    name: 'Silvermine Lake',
    href: null,
    site: null,
    lat: 41.29,
    lon: -74.05,
    stateCode: 'ny',
  } as FreshwaterRow;
  assert.match(freshwaterCatalogHref(lake), /selected=freshwater/);
  const gauge = {
    ...lake,
    id: 'river-01374500',
    href: '/fishing/01374500',
    site: '01374500',
  } as FreshwaterRow;
  assert.equal(freshwaterCatalogHref(gauge), '/fishing/01374500');
});

test('catalog load rewrites leftover freshwater board hrefs to the map', () => {
  const item = catalogRowToItem(
    {
      id: 'freshwater:lake-Orange-Silvermine Lake-192',
      slug: null,
      kind: 'freshwater_spot',
      name: 'Silvermine Lake',
      href: '/fishing/freshwater?state=ny&q=Silvermine+Lake',
      mapHref: '/map?lat=41.29&lng=-74.05&zoom=12&preset=fish&selected=freshwater%3Alake-Orange-Silvermine+Lake-192',
      sourceId: null,
      tags: ['Lake'],
      meta: {},
      searchText: 'silvermine lake',
    },
    {
      name: 'Silvermine Lake',
      lat: 41.29,
      lng: -74.05,
      elevationFt: null,
      state: 'ny',
      region: 'NY · Lake',
      terrain: 'water',
    },
  );
  assert.equal(
    item.href,
    '/map?lat=41.29&lng=-74.05&zoom=12&preset=fish&selected=freshwater%3Alake-Orange-Silvermine+Lake-192',
  );
});
