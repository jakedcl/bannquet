import assert from 'node:assert/strict'
import test from 'node:test'
import { buildRiWaterRows } from '@/lib/fishing/fishing-waters'
import type { RiDashboardRow } from '@/lib/fishing/ri-waters-dem'
import { fetchRiDashboardRows } from '@/lib/fishing/ri-waters-dem'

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

const hasNetwork = process.env.FISHING_LIVE_TEST === '1' || process.env.CI !== 'true'

test('RI DEM dashboard loader (live)', { skip: !hasNetwork }, async () => {
  const rows = await fetchRiDashboardRows()
  assert.ok(rows.length >= 300, `expected hundreds of rows, got ${rows.length}`)
  const kinds = new Set(rows.map((row) => row.kind))
  assert.ok(kinds.has('fishing_access') || kinds.has('boat_launch') || kinds.has('fishing_pier'))
  assert.ok(kinds.has('coastal_access'))
  assert.ok(kinds.has('stocking'))
  assert.ok(kinds.has('lake'))
  for (const row of rows) {
    assert.ok(Number.isFinite(row.lat) && Number.isFinite(row.lon), `missing point for ${row.id}`)
    assert.ok(row.sourceName.startsWith('RI DEM'))
    assert.equal(row.sourceHref, 'https://dem.ri.gov/natural-resources-bureau/fish-wildlife')
  }
})