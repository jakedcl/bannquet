import assert from 'node:assert/strict'
import test from 'node:test'
import { buildPaWaterRows, paGisKindToWaterType } from '@/lib/fishing/fishing-waters'
import type { PaPfbcDashboardRow } from '@/lib/fishing/pa-waters-pfbc'

const SAMPLE: PaPfbcDashboardRow = {
  id: 'paf-wild_trout_stream-9-42',
  gisKind: 'wild_trout_stream',
  name: 'Spring Creek',
  water: 'Spring Creek',
  county: 'Centre',
  town: null,
  lat: 40.86,
  lon: -77.75,
  description: 'Class A wild brook trout · Not stocked',
  accessType: null,
  stockingInfo: null,
  regsText: null,
  sourceHref: 'https://www.pa.gov/agencies/fishandboat/fishing',
  sourceName: 'PASDA PAFishBoat',
  sourceNote: 'PFBC Class A wild trout streams, layer dated 202608',
  status: 'Wild trout',
  acres: null,
  href: null,
}

test('PFBC dashboard rows map to wild trout with coordinates and source note', () => {
  assert.equal(paGisKindToWaterType('wild_trout_stream'), 'wild_trout')
  assert.equal(paGisKindToWaterType('stocked_stream'), 'stocking')
  assert.equal(paGisKindToWaterType('fishing_access'), 'fishing_access')
  const [row] = buildPaWaterRows([SAMPLE])
  assert.equal(row.type, 'wild_trout')
  assert.equal(row.lat, 40.86)
  assert.equal(row.lon, -77.75)
  assert.ok(row.sourceName.includes('PASDA'))
  assert.ok(row.sourceName.includes('202608'))
})

test('PA stocking sections use stocking type', () => {
  const stocked: PaPfbcDashboardRow = {
    ...SAMPLE,
    id: 'paf-stocked_stream-26-1',
    gisKind: 'stocked_stream',
    stockingInfo: 'On the 2026 trout stocking list (no stocking dates in this data)',
    description: 'On the 2026 trout stocking list (no stocking dates in this data)',
    status: 'On stocking list',
  }
  const [row] = buildPaWaterRows([stocked])
  assert.equal(row.type, 'stocking')
  assert.equal(row.when, row.stockingInfo)
})