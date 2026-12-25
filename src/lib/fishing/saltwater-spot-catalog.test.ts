import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { isDatabaseConfigured } from '@/db';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import { loadSaltwaterSpotFromCatalog } from '@/lib/catalog/load-saltwater-spot';
import {
  catalogSaltwaterSpotMayOpen,
  catalogWireFromMeta,
  readSaltwaterSalinityClass,
} from '@/lib/fishing/saltwater-spot-catalog';

const shoreWire = {
  id: 'shore-great-kills',
  name: 'Great Kills Park',
  stateLabel: 'NY',
  kind: 'Coastal access',
  lat: 40.5436508,
  lon: -74.1261469,
  status: 'NPS Gateway.',
  county: 'Richmond',
  town: 'Staten Island',
  tide: null,
  sensor: null,
  sourceName: 'NYC Parks / NPS / NYS DEC (curated shore spots)',
  sourceHref: 'https://www.dec.ny.gov/things-to-do/saltwater-fishing',
  href: '/fishing/saltwater/place/shore-great-kills',
  external: false,
  linkOnly: false,
};

test('saltwater spot pages read catalog wire and stored salinity, not live GIS', () => {
  const files = [
    'src/app/fishing/saltwater/place/[id]/page.tsx',
    'src/lib/fishing/saltwater-places-load.ts',
    'src/lib/catalog/load-saltwater-spot.ts',
    'src/lib/catalog/load-saltwater-spots.server.ts',
  ];
  for (const file of files) {
    const source = readFileSync(resolve(file), 'utf8');
    assert.equal(source.includes('loadSaltwaterGisFeatures'), false, file);
    assert.equal(source.includes('loadClassifiedSaltwaterSpotIds'), false, file);
    assert.equal(source.includes('loadSaltwaterPlaceFromGis'), false, file);
  }
  const loader = readFileSync(resolve('src/lib/catalog/load-saltwater-spot.ts'), 'utf8');
  assert.match(loader, /catalog_entries/);
  assert.match(loader, /CatalogUnavailableError/);
  assert.match(loader, /meta\.wire/);
  const pageLoader = readFileSync(resolve('src/lib/fishing/saltwater-places-load.ts'), 'utf8');
  assert.match(pageLoader, /loadSaltwaterSpotFromCatalog/);
  assert.match(pageLoader, /loadSaltwaterBoardRowsFromCatalog/);
  assert.equal(pageLoader.includes('saltwaterCatalogSpotPagesActive'), false);
});

test('stored salinityClass keeps inland GIS ids closed and saltwater ids open', () => {
  assert.equal(readSaltwaterSalinityClass({ salinityClass: 'saltwater' }), 'saltwater');
  assert.equal(readSaltwaterSalinityClass({ wire: shoreWire }), null);
  assert.equal(catalogSaltwaterSpotMayOpen('shore-great-kills', { salinityClass: 'saltwater', wire: shoreWire }), true);
  assert.equal(catalogSaltwaterSpotMayOpen('shore-great-kills', { wire: shoreWire }), false);
  assert.equal(
    catalogSaltwaterSpotMayOpen('ctf-boat_launch-260', { salinityClass: 'freshwater', wire: { id: 'ctf-boat_launch-260' } }),
    false,
  );
  assert.equal(catalogSaltwaterSpotMayOpen('ctf-boat_launch-260', { wire: { id: 'ctf-boat_launch-260' } }), false);
  assert.equal(catalogSaltwaterSpotMayOpen('not-a-real-spot', { salinityClass: 'freshwater' }), true);
});

test('catalog wire must match the requested spot id', () => {
  assert.equal(catalogWireFromMeta('shore-great-kills', { wire: shoreWire })?.name, 'Great Kills Park');
  assert.equal(catalogWireFromMeta('shore-great-kills', { wire: { ...shoreWire, id: 'other' } }), null);
  assert.equal(catalogWireFromMeta('shore-great-kills', {}), null);
});

test('catalog saltwater spot loader throws when the database is missing', async (t) => {
  if (isDatabaseConfigured()) {
    t.skip('DATABASE_URL is set');
    return;
  }
  await assert.rejects(() => loadSaltwaterSpotFromCatalog('shore-great-kills'), CatalogUnavailableError);
});

test('preview catalog opens Great Kills from stored wire and keeps Burr Pond closed', async (t) => {
  if (!isDatabaseConfigured()) {
    t.skip('DATABASE_URL is required to read catalog saltwater spots');
    return;
  }
  const shore = await loadSaltwaterSpotFromCatalog('shore-great-kills');
  if (!shore) {
    t.skip('preview catalog has not stored salinityClass yet');
    return;
  }
  assert.equal(shore.id, 'shore-great-kills');
  assert.equal(shore.name, 'Great Kills Park');
  const inland = await loadSaltwaterSpotFromCatalog('ctf-boat_launch-260');
  assert.equal(inland, null);
});
