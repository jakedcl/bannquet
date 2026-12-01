import assert from 'node:assert/strict'
import test from 'node:test'
import { buildCtWaterRows } from '@/lib/fishing/fishing-waters'
import type { CtDashboardRow } from '@/lib/fishing/ct-waters-deep'

const sampleStream: CtDashboardRow = {
  id: 'ctf-stocked_stream-1',
  kind: 'stocking_stream',
  name: 'Farmington River',
  county: 'Hartford',
  town: 'Barkhamsted',
  lat: 41.92,
  lon: -72.9,
  sourceHref: 'https://portal.ct.gov/deep/fishing',
  stockingInfo: 'Last stocked Apr 12, 2026 (per DEEP data)',
  regsText: null,
  status: 'Last stocked Apr 12, 2026',
  description: null,
  accessType: null,
  launch: null,
  when: 'Apr 12, 2026',
  species: 'Trout',
}

const sampleEnhanced: CtDashboardRow = {
  id: 'ctf-best_fishing_lake-9',
  kind: 'enhanced_fishing',
  name: 'Silver Lake',
  county: 'Fairfield',
  town: 'Milford',
  lat: 41.2,
  lon: -73.05,
  sourceHref: 'https://portal.ct.gov/example',
  stockingInfo: null,
  regsText: null,
  status: 'CT DEEP enhanced fishing list',
  description: 'CT DEEP enhanced fishing opportunity list · Owner: Town',
  accessType: null,
  launch: null,
  when: null,
  species: null,
}

test('CT dashboard rows map to stocking and lake table types', () => {
  const rows = buildCtWaterRows([sampleStream, sampleEnhanced])
  assert.equal(rows[0]?.type, 'stocking')
  assert.equal(rows[0]?.county, 'Hartford')
  assert.equal(rows[0]?.lat, 41.92)
  assert.equal(rows[1]?.type, 'lake')
  assert.equal(rows[1]?.status, 'CT DEEP enhanced fishing list')
})