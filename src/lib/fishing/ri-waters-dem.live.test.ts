import assert from 'node:assert/strict'
import test from 'node:test'
import { fetchRiDashboardRows } from '@/lib/fishing/ri-waters-dem'

test('RI DEM dashboard loader (live)', async () => {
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
