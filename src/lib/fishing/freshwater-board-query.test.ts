import assert from 'node:assert/strict';
import test from 'node:test';
import {
  filterFreshwaterRows,
  paginateRows,
  readFreshwaterBoardQuery,
  slimFreshwaterRow,
  wireRowToFreshwaterRow,
} from '@/lib/fishing/freshwater-board-query';
import type { FreshwaterRow } from '@/lib/fishing/freshwater-rows';

function row(partial: Partial<FreshwaterRow> & Pick<FreshwaterRow, 'id' | 'name' | 'kind'>): FreshwaterRow {
  return {
    id: partial.id,
    name: partial.name,
    stateLabel: partial.stateLabel ?? 'NY',
    stateCode: partial.stateCode ?? 'ny',
    kind: partial.kind,
    status: partial.status ?? null,
    href: partial.href ?? null,
    external: partial.external ?? false,
    usgsHref: partial.usgsHref ?? null,
    search: partial.search ?? partial.name.toLowerCase(),
    site: null,
    flow: null,
    flowSort: null,
    flowState: null,
    temp: null,
    tempState: null,
    verdict: null,
    county: partial.county ?? null,
    town: partial.town ?? null,
    species: partial.species ?? null,
    acres: null,
    note: null,
    launch: null,
    when: null,
    number: null,
    numberSort: null,
    lat: partial.lat ?? null,
    lon: partial.lon ?? null,
    stockingInfo: null,
    regsText: partial.regsText ?? null,
    description: null,
    accessType: null,
    photoHref: null,
    sourceName: null,
    sourceHref: null,
    linkOnly: false,
  };
}

test('board query defaults paginate at four hundred rows', () => {
  const params = readFreshwaterBoardQuery(new URLSearchParams());
  assert.equal(params.limit, 400);
  assert.equal(params.offset, 0);
});

test('summary wire rows drop heavy fields and round-trip for the table', () => {
  const full = row({
    id: '1',
    name: 'ESOPUS CREEK',
    kind: 'River',
    regsText: 'Special',
    county: 'Ulster',
    description: 'x'.repeat(500),
    lat: 42,
    lon: -74,
  });
  const slim = slimFreshwaterRow(full);
  assert.equal(slim.name, 'ESOPUS CREEK');
  assert.ok(!('flow' in slim));
  assert.equal(slim.lat, 42);
  assert.equal(slim.lon, -74);
  const back = wireRowToFreshwaterRow(slim);
  assert.equal(back.name, full.name);
  assert.equal(back.regsText, full.regsText);
  assert.equal(back.county, full.county);
  assert.equal(back.lat, 42);
  assert.equal(back.lon, -74);
});

test('server filter and pagination shrink responses', () => {
  const rows = [
    row({ id: 'a', name: 'Alpha Brook', kind: 'River', county: 'Aroostook' }),
    row({ id: 'b', name: 'Beta Pond', kind: 'Lake', county: 'Essex' }),
    row({ id: 'c', name: 'Gamma Creek', kind: 'River', county: 'Essex' }),
  ];
  const filtered = filterFreshwaterRows(rows, 'essex', 'all');
  assert.equal(filtered.length, 2);
  const page = paginateRows(filtered, 0, 1);
  assert.equal(page.length, 1);
  assert.ok(JSON.stringify(page).length < JSON.stringify(rows).length);
});