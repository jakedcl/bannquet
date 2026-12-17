import assert from 'node:assert/strict';
import test from 'node:test';
import { WATER_STATIONS_GEOJSON } from '@/lib/maps/generated/water-stations-geojson';
import { RIVER_GAUGE_CATALOG, riverGaugeCatalogCount } from './river-gauge-catalog';

test('river catalog matches map river pins', () => {
  const mapRiverIds = new Set(
    WATER_STATIONS_GEOJSON.features.filter((f) => f.properties.kind === 'river').map((f) => f.properties.id),
  );
  const catalogIds = new Set(RIVER_GAUGE_CATALOG.map((g) => g.site));
  assert.equal(riverGaugeCatalogCount(), catalogIds.size);
  assert.deepEqual([...catalogIds].sort(), [...mapRiverIds].sort());
});