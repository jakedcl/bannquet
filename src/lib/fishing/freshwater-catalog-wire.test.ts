import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { isDatabaseConfigured } from '@/db';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import { loadFreshwaterSpotRowsFromCatalog } from '@/lib/catalog/load-freshwater-spots.server';
import {
  catalogWireFromFreshwaterMeta,
  freshwaterRowFromCatalogWire,
  freshwaterRowToCatalogWire,
  freshwaterBoardIncludesRow,
  freshwaterBoardLinkRows,
  freshwaterTabIncludesKind,
  isFreshwaterMapIdentityRow,
  overlayLiveFreshwaterGauges,
} from '@/lib/fishing/freshwater-catalog-wire';
import type { FreshwaterRow } from '@/lib/fishing/freshwater-rows';
import type { GaugeView } from '@/lib/fishing/readings';

const lake: FreshwaterRow = {
  id: 'lake-Orange-Silvermine Lake-192',
  name: 'Silvermine Lake',
  stateLabel: 'NY',
  stateCode: 'ny',
  kind: 'Lake',
  status: 'Largemouth Bass',
  href: null,
  external: false,
  usgsHref: null,
  search: 'silvermine lake orange largemouth bass lake ny',
  site: null,
  flow: null,
  flowSort: null,
  flowState: null,
  temp: null,
  tempState: null,
  verdict: null,
  county: 'Orange',
  town: null,
  species: 'Largemouth Bass',
  acres: '84',
  note: null,
  launch: 'Hand Launch',
  when: null,
  number: null,
  numberSort: null,
  lat: 41.29,
  lon: -74.05,
  stockingInfo: null,
  regsText: null,
  description: null,
  accessType: null,
  photoHref: null,
  sourceName: 'NY Open Data',
  sourceHref: 'https://data.ny.gov',
  linkOnly: false,
};

test('catalog wire keeps lake board detail and drops live flow fields', () => {
  const wire = freshwaterRowToCatalogWire({ ...lake, flow: '10 cfs', flowState: 'value' });
  assert.equal(wire.species, 'Largemouth Bass');
  assert.equal(wire.acres, '84');
  assert.equal('flow' in wire, false);
  const row = freshwaterRowFromCatalogWire(wire);
  assert.equal(row.launch, 'Hand Launch');
  assert.equal(row.flow, null);
  assert.equal(catalogWireFromFreshwaterMeta({ freshwaterKind: 'Lake', wire })?.id, lake.id);
  assert.equal(catalogWireFromFreshwaterMeta({ freshwaterKind: 'Lake' }), null);
});

test('tab filters keep GIS lake and trout rows on the same tabs as the live board', () => {
  assert.equal(freshwaterTabIncludesKind('lakes', 'Lake'), true);
  assert.equal(freshwaterTabIncludesKind('rivers', 'Lake'), false);
  assert.equal(freshwaterTabIncludesKind('rivers', 'Trout stream'), true);
  assert.equal(freshwaterTabIncludesKind('all', 'Angler parking'), true);
  assert.equal(freshwaterTabIncludesKind('all', 'Link'), false);
  assert.equal(
    freshwaterBoardIncludesRow('ny', 'lakes', { id: 'lake-Orange-Silvermine Lake-192', kind: 'Lake', stateCode: 'ny' }),
    true,
  );
  assert.equal(
    freshwaterBoardIncludesRow('ny', 'lakes', { id: 'ny-launch-1', kind: 'Boat launch', stateCode: 'ny' }),
    false,
  );
  assert.equal(
    freshwaterBoardIncludesRow('all', 'lakes', { id: 'ny-launch-1', kind: 'Boat launch', stateCode: 'ny' }),
    false,
  );
  assert.equal(
    freshwaterBoardIncludesRow('nh', 'lakes', { id: 'nh-lake-3', kind: 'Lake', stateCode: 'nh' }),
    true,
  );
  assert.equal(
    freshwaterBoardIncludesRow('nh', 'lakes', { id: 'nh-access-1', kind: 'Fishing access', stateCode: 'nh' }),
    false,
  );
  assert.equal(
    freshwaterBoardIncludesRow('all', 'rivers', { id: 'mef-wild_trout-1', kind: 'Wild trout', stateCode: 'me' }),
    false,
  );
  assert.equal(
    freshwaterBoardIncludesRow('ny', 'all', { id: 'ny-stock-2025-Basic Creek-0', kind: 'Stocking', stateCode: 'ny' }),
    true,
  );
});

test('Vermont stocking tab keeps the official schedule link', () => {
  const rows = freshwaterBoardLinkRows('vt', 'stocking', [
    { ...lake, id: 'vt-1', stateCode: 'vt', stateLabel: 'VT', kind: 'Wild trout' },
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.id, 'link-stocking-vt-0');
  assert.equal(freshwaterBoardLinkRows('vt', 'all', [
    { ...lake, id: 'vt-1', stateCode: 'vt', stateLabel: 'VT', kind: 'Wild trout' },
  ]).length, 0);
});

test('map identity pins stay rivers, NY lakes, and NY/ME stocking', () => {
  assert.equal(isFreshwaterMapIdentityRow({ id: 'river-01362500', kind: 'River', site: '01362500' }), true);
  assert.equal(isFreshwaterMapIdentityRow({ id: 'lake-Orange-Silvermine Lake-192', kind: 'Lake', site: null }), true);
  assert.equal(isFreshwaterMapIdentityRow({ id: 'paf-lake-1', kind: 'Lake', site: null }), false);
  assert.equal(isFreshwaterMapIdentityRow({ id: 'ny-stock-1', kind: 'Stocking', site: null }), true);
});

test('live USGS overlay fills river flow from the gauge site', () => {
  const river = freshwaterRowFromCatalogWire(
    freshwaterRowToCatalogWire({
      ...lake,
      id: 'river-01362500',
      name: 'Esopus Creek',
      kind: 'River',
      href: '/fishing/01362500',
      site: '01362500',
    }),
  );
  const gauge = {
    site: '01362500',
    flow: '7470 cfs',
    flowState: 'value',
    temp: null,
    tempState: null,
    verdict: 'Normal',
  } as unknown as GaugeView;
  const [overlaid] = overlayLiveFreshwaterGauges([river], [gauge]);
  assert.equal(overlaid?.flow, '7470 cfs');
  assert.equal(overlaid?.site, '01362500');
});

test('runtime freshwater board, map pins, and GIS enrich read catalog wire', () => {
  for (const file of [
    'src/lib/fishing/freshwater-page-data.ts',
    'src/lib/fishing/map-places.ts',
    'src/lib/fishing/fishing-gis-enrich.ts',
    'src/lib/catalog/load-freshwater-spots.server.ts',
  ]) {
    const source = readFileSync(resolve(file), 'utf8');
    assert.equal(source.includes('loadNyDecDashboardRows'), false, file);
    assert.equal(source.includes('loadFishingLakes'), false, file);
    assert.match(source, /loadFreshwaterSpotRowsFromCatalog|catalog_entries/);
  }
});

test('freshwater catalog loader throws when the database is missing', async (t) => {
  if (isDatabaseConfigured()) {
    t.skip('DATABASE_URL is set');
    return;
  }
  await assert.rejects(() => loadFreshwaterSpotRowsFromCatalog(), CatalogUnavailableError);
});
