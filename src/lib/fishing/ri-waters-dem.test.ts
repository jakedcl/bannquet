import assert from 'node:assert/strict'
import test from 'node:test'
import { buildRiWaterRows } from '@/lib/fishing/fishing-waters'
import type { RiDashboardRow } from '@/lib/fishing/ri-waters-dem'

const sample: RiDashboardRow = {
  id: 'rif-stocked_lake-12',
  kind: 'lake',
  name: 'OLNEY POND',
  water: 'Olney Pond',
  town: 'Lincoln',
  lat: 41.9,
  lon: -71.45,
  description: 'RI DEM trout-stocked lake or pond · Stocking: 200',
  accessType: null,
  stockingInfo: 'Stocking: 200',
  species: '200',
  acres: '82',
  launch: 'Yes',
  status: '200',
  sourceHref: 'https://dem.ri.gov/natural-resources-bureau/fish-wildlife',
  sourceName: 'RI DEM trout-stocked lakes (same map)',
}

test('RI dashboard rows keep coordinates and per-layer source labels', () => {
  const [row] = buildRiWaterRows([sample])
  assert.equal(row.lat, 41.9)
  assert.equal(row.lon, -71.45)
  assert.equal(row.type, 'lake')
  assert.equal(row.acres, '82')
  assert.equal(row.sourceName, 'RI DEM trout-stocked lakes (same map)')
  assert.equal(row.sourceHref, 'https://dem.ri.gov/natural-resources-bureau/fish-wildlife')
})
