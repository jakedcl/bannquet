import assert from 'node:assert/strict';
import test from 'node:test';
import { rowsForBoardCache } from '@/lib/fishing/freshwater-board-cache';
import { isFullFreshwaterRow, slimFreshwaterRow } from '@/lib/fishing/freshwater-board-query';
import type { FreshwaterRow } from '@/lib/fishing/freshwater-rows';

function row(overrides: Partial<FreshwaterRow>): FreshwaterRow {
  return {
    id: 'x',
    name: 'POND',
    stateLabel: 'NJ',
    stateCode: 'nj',
    kind: 'Lake',
    status: null,
    href: null,
    external: false,
    usgsHref: null,
    search: 'pond',
    site: null,
    flow: null,
    flowSort: null,
    flowState: null,
    temp: null,
    tempState: null,
    verdict: null,
    county: 'Bergen',
    town: null,
    species: null,
    acres: null,
    note: null,
    launch: null,
    when: null,
    number: null,
    numberSort: null,
    lat: 41.1,
    lon: -74.2,
    stockingInfo: null,
    regsText: null,
    description: 'x'.repeat(2000),
    accessType: null,
    photoHref: null,
    sourceName: 'NJ',
    sourceHref: 'https://example.com',
    linkOnly: false,
    ...overrides,
  };
}

test('summary cache rows stay wire-sized and keep map coordinates', () => {
  const full = row({ id: '1', name: 'BIG LAKE' });
  const cached = rowsForBoardCache('summary', [full]);
  assert.equal(cached.length, 1);
  const wire = cached[0]!;
  assert.ok(!isFullFreshwaterRow(wire));
  assert.equal(wire.lat, 41.1);
  assert.equal(wire.lon, -74.2);
  assert.ok(!('description' in wire));
  const fullJson = JSON.stringify(full);
  const wireJson = JSON.stringify(wire);
  assert.ok(wireJson.length < fullJson.length * 0.5);
});

test('detail layout keeps full rows for per-state tables', () => {
  const full = row({ kind: 'River', flow: '120 cfs' });
  const cached = rowsForBoardCache('River', [full]);
  assert.equal(cached.length, 1);
  assert.ok(isFullFreshwaterRow(cached[0]!));
  assert.equal(cached[0]!.flow, '120 cfs');
});

test('many summary rows fit under typical data cache limits', () => {
  const rows = Array.from({ length: 12_000 }, (_, index) =>
    row({ id: String(index), name: `LAKE ${index}`, description: 'D'.repeat(500) }),
  );
  const slim = rows.map((item) => slimFreshwaterRow(item));
  const bytes = Buffer.byteLength(JSON.stringify(slim), 'utf8');
  assert.ok(bytes < 4_500_000, `slim cache payload should stay under 4.5MB (got ${bytes})`);
});