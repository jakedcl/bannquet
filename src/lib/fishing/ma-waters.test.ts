import assert from 'node:assert/strict'
import test from 'node:test'
import { buildMaWaterRows } from '@/lib/fishing/fishing-waters'
import type { MaDashboardRow } from '@/lib/fishing/ma-waters'

const trout: MaDashboardRow = {
  id: 'maf-trout_stream-100',
  gisKind: 'trout_stream',
  name: 'WESTFIELD RIVER',
  water: null,
  town: null,
  lat: 42.35,
  lon: -72.9,
  description: 'Coldwater fishery (cold-water species found in fish samples)',
  accessType: null,
  launch: null,
  stockingInfo: null,
  status: 'Coldwater fishery',
  sourceName: 'MassWildlife Coldwater Fisheries Resources (MassGIS)',
  sourceHref: 'https://www.mass.gov/info-details/massgis-data-downloads',
  featureHref: 'https://www.mass.gov/info-details/massgis-data-downloads',
  sourceNote: 'MassWildlife Coldwater Fisheries Resources (mapped from fish samples, no date published)',
}

test('buildMaWaterRows keeps stable ids and coordinates for map popups', () => {
  const [row] = buildMaWaterRows([trout])
  assert.equal(row.id, 'maf-trout_stream-100')
  assert.equal(row.type, 'trout_stream')
  assert.equal(row.lat, 42.35)
  assert.equal(row.state, 'ma')
  assert.match(row.sourceName, /Coldwater Fisheries/)
  assert.equal(row.regsText, null)
})