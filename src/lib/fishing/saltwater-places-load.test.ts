import assert from 'node:assert/strict';
import test from 'node:test';
import { saltwaterSpotIdStateFilter } from '@/lib/fishing/saltwater-places-load';
import { assembleSaltwaterRows, SALTWATER_SPOT_TYPES } from '@/lib/fishing/saltwater-rows';
import { buildSaltwaterGisRows, buildShoreSpotRows } from '@/lib/fishing/fishing-waters';
import { SHORE_SPOTS } from '@/lib/fishing/shore-spots';
import type { SaltwaterGisFeature } from '@/lib/fishing/saltwater-waters-gis';

test('saltwaterSpotIdStateFilter maps GIS prefixes and shore spots', () => {
  assert.equal(saltwaterSpotIdStateFilter('njf-fishing_access-1'), 'nj');
  assert.equal(saltwaterSpotIdStateFilter('maf-boat_launch-129'), 'ma');
  assert.equal(saltwaterSpotIdStateFilter('ctf-coastal_access-9'), 'ct');
  assert.equal(saltwaterSpotIdStateFilter('mef-coastal_access-320'), 'me');
  assert.equal(saltwaterSpotIdStateFilter('shore-great-kills'), 'ny');
  assert.equal(saltwaterSpotIdStateFilter('unknown-id'), null);
});

test('every assembled spot id resolves through its state filter bucket', () => {
  const sampleFeatures: SaltwaterGisFeature[] = [
    {
      type: 'Feature',
      id: 'njf-fishing_access-16978',
      geometry: { type: 'Point', coordinates: [-74.0, 40.4] },
      properties: {
        kind: 'fishing_access',
        name: 'Sample NJ',
        source: 'nj',
        href: 'https://example.test',
        objectId: '16978',
        state: 'NJ',
      },
    },
    {
      type: 'Feature',
      id: 'maf-boat_launch-129',
      geometry: { type: 'Point', coordinates: [-70.5, 42.1] },
      properties: {
        kind: 'boat_launch',
        name: 'Sample MA',
        source: 'ma',
        href: 'https://example.test',
        objectId: '129',
        state: 'MA',
      },
    },
  ];
  const waters = [
    ...buildSaltwaterGisRows(sampleFeatures).filter((row) => SALTWATER_SPOT_TYPES.has(row.type)),
    ...buildShoreSpotRows(SHORE_SPOTS),
  ];
  for (const water of waters) {
    const filter = saltwaterSpotIdStateFilter(water.id);
    assert.ok(filter, `missing state filter for ${water.id}`);
    const { rows } = assembleSaltwaterRows(filter, sampleFeatures);
    assert.ok(
      rows.some((row) => row.id === water.id),
      `spot ${water.id} not in ${filter} slice`,
    );
  }
});