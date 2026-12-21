import assert from 'node:assert/strict';
import test from 'node:test';
import { MOUNTAIN_GAUGES } from '@/lib/fishing/gauges';
import {
  assertCuratedFreshwaterCoversCatalog,
  CURATED_FRESHWATER_PLACES,
  FRESHWATER_DIRECTORY_RANK,
  freshwaterPlaceDisplayName,
  freshwaterDirectoryRank,
} from '@/lib/fishing/freshwater-place';
import { buildHomePlaceSelectorRows } from '@/lib/places-directory';

test('curated freshwater places cover every catalog gauge', () => {
  assertCuratedFreshwaterCoversCatalog();
  assert.equal(CURATED_FRESHWATER_PLACES.length, MOUNTAIN_GAUGES.length);
});

test('freshwater place names are angler-facing, not bare USGS ids', () => {
  for (const gauge of MOUNTAIN_GAUGES) {
    const name = freshwaterPlaceDisplayName(gauge.site);
    assert.match(name, /\D/, `expected a word name for ${gauge.site}, got ${name}`);
    assert.ok(!/^USGS \d+$/.test(name), `raw USGS code for ${gauge.site}: ${name}`);
  }
});

test('home place selector lists premier rivers before alphabetical tail', () => {
  const freshwater = buildHomePlaceSelectorRows().filter((row) => row.kind === 'freshwater');
  assert.ok(freshwater.length > 0);
  const first = freshwater[0]!;
  assert.equal(first.href, '/fishing/01420500');
  assert.equal(first.name, 'Beaver Kill');
  for (const site of FRESHWATER_DIRECTORY_RANK) {
    assert.ok(freshwaterDirectoryRank(site) < 1000);
  }
  assert.ok(!/^USGS /.test(first.name));
});