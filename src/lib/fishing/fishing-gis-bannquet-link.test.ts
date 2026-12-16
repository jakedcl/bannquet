import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { fishingGisBannquetLink } from '@/lib/fishing/fishing-gis-bannquet-link';

describe('fishing GIS bannquet page links', () => {
  test('USGS flow links to the gauge page when the site is curated', () => {
    const link = fishingGisBannquetLink({ kind: 'usgs_flow', objectId: '01362500' });
    assert.deepEqual(link, { href: '/fishing/01362500', label: 'Gauge page' });
  });

  test('USGS flow omits a gauge page when the site is not curated', () => {
    assert.equal(fishingGisBannquetLink({ kind: 'usgs_flow', objectId: '99999999' }), null);
  });

  test('saltwater place link is omitted for link-only kinds', () => {
    assert.equal(
      fishingGisBannquetLink({ kind: 'ocean_fishing_area', objectId: '1' }, 'me-ocean_fishing_area-1'),
      null,
    );
  });

  test('explicit bannquetHref wins', () => {
    assert.deepEqual(
      fishingGisBannquetLink({ bannquetHref: '/fishing/freshwater', kind: 'lake_guide' }),
      { href: '/fishing/freshwater', label: 'Freshwater board' },
    );
  });
});