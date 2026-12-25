import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { slimFreshwaterRow } from '@/lib/fishing/freshwater-board-query';
import { assembleFreshwaterRows } from '@/lib/fishing/freshwater-rows';
import { readFreshwaterState, readFreshwaterTab } from '@/lib/fishing/freshwater-states';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..');

test('freshwater index redirects into Conditions Places tab', () => {
  const src = readFileSync(join(repoRoot, 'src/app/fishing/(board)/freshwater/page.tsx'), 'utf8');
  assert.match(src, /fishingBoardRedirect/);
  assert.match(src, /permanentRedirect/);
});

test('board API query params normalize like the page', () => {
  assert.equal(readFreshwaterState('nj'), 'nj');
  assert.equal(readFreshwaterTab('rivers'), 'rivers');
});

test('merged all-states payload is JSON-sized, not flight-sized', () => {
  const listing = assembleFreshwaterRows('all', 'all', {
    gauges: [],
    lakes: [],
    nyStocking: [],
    meStocking: [],
    njWaters: Array.from({ length: 800 }, (_, index) => ({
      id: `nj-${index}`,
      kind: 'lake' as const,
      name: `WATER ${index}`,
      water: `WATER ${index}`,
      county: 'Bergen',
      town: 'Ramsey',
      lat: 41,
      lon: -74,
      description: 'A'.repeat(400),
      accessType: null,
      photoHref: null,
      sourceHref: 'https://example.com',
      sourceName: 'NJ',
      stockingInfo: null,
      regsText: null,
      status: null,
      acres: null,
      when: null,
      number: null,
      href: null,
    })),
    meDashboard: [],
    nhWaters: [],
    ctDeep: [],
    ma: [],
    paPfbc: [],
    riDem: [],
    parking: [],
    vt: [],
    nyDec: [],
    stockingYear: null,
  });
  const slimRows = listing.rows.map((item) => slimFreshwaterRow(item));
  const page = { ...listing, rows: slimRows.slice(0, 400), total: slimRows.length, offset: 0, limit: 400, kinds: ['Lake'] };
  const bytes = Buffer.byteLength(JSON.stringify(page), 'utf8');
  assert.ok(bytes < 500_000, 'one paginated slim page should stay under half a megabyte');
  assert.ok(slimRows.length >= 800);
  const fullBytes = Buffer.byteLength(JSON.stringify({ rows: listing.rows }), 'utf8');
  const slimBytes = Buffer.byteLength(JSON.stringify({ rows: slimRows }), 'utf8');
  assert.ok(slimBytes < fullBytes * 0.6, 'slim rows should materially shrink JSON');
});

test('board loader reads catalog wire and overlays live USGS, with no GIS fan-out', () => {
  const src = readFileSync(join(repoRoot, 'src/lib/fishing/freshwater-page-data.ts'), 'utf8');
  assert.match(src, /loadFreshwaterSpotRowsFromCatalog/);
  assert.match(src, /overlayLiveFreshwaterGauges/);
  assert.match(src, /loadMountainGauges/);
  assert.doesNotMatch(src, /loadNyDecDashboardRows/);
  assert.doesNotMatch(src, /loadFishingLakes/);
  assert.doesNotMatch(src, /loadCachedAllBoard/);
  assert.doesNotMatch(src, /unstable_cache/);
  assert.match(src, /rowsForBoardCache/);
});