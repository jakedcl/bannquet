import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { assembleFreshwaterRows, freshwaterLayout } from '@/lib/fishing/freshwater-rows';
import type { FreshwaterBoardPayload } from '@/lib/fishing/freshwater-page-data';
import { readFreshwaterState, readFreshwaterTab } from '@/lib/fishing/freshwater-states';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..');

test('freshwater page shell loads board data over JSON, not RSC props', () => {
  const src = readFileSync(join(repoRoot, 'src/app/fishing/(board)/freshwater/page.tsx'), 'utf8');
  assert.doesNotMatch(src, /assembleFreshwaterRows/);
  assert.doesNotMatch(src, /loadMountainGauges/);
  assert.match(src, /FreshwaterBoardLoader/);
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
  const payload: FreshwaterBoardPayload = {
    layout: freshwaterLayout('all', 'all'),
    rows: listing.rows,
    sourceLinks: listing.sourceLinks,
    emptyLinks: listing.emptyLinks,
    trout: null,
    stockingNote: null,
    stockingTruncated: false,
    problems: [],
    parkingError: null,
    parkingTruncated: false,
  };
  const bytes = Buffer.byteLength(JSON.stringify(payload), 'utf8');
  assert.ok(bytes > 500_000, 'fixture should exceed half a megabyte');
  assert.ok(payload.rows.length >= 800);
});