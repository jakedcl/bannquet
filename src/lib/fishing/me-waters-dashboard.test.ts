import assert from 'node:assert/strict'
import test from 'node:test'
import { buildMeDashboardWaterRows } from '@/lib/fishing/fishing-waters'
import type { MeDashboardRow } from '@/lib/fishing/me-waters-dashboard'

const launchRow: MeDashboardRow = {
  id: 'mef-boat_launch-42',
  kind: 'boat_launch',
  name: 'Rangeley Lake boat launch',
  water: 'Rangeley Lake',
  county: 'Franklin',
  town: 'Rangeley',
  lat: 44.97,
  lon: -70.65,
  description: 'Ramp: concrete · Tide: Freshwater',
  status: 'Freshwater',
  species: null,
  stockingInfo: null,
  regsText: null,
  accessType: 'Concrete',
  href: 'https://www.maine.gov/ifw/fishing-boating/fishing/',
  sourceName: 'Maine GeoLibrary boat launches',
  sourceHref: 'https://example.com/launches',
  sourceNote: 'Maine GeoLibrary public boat launches',
}

const heritageRow: MeDashboardRow = {
  id: 'mef-wild_trout-7',
  kind: 'wild_trout',
  name: 'Little Concord Pond',
  water: 'Little Concord Pond',
  county: null,
  town: null,
  lat: 44.2,
  lon: -70.9,
  description: 'Maine Heritage Fish Water',
  status: 'Heritage BKT',
  species: 'Brook trout (heritage code BKT)',
  stockingInfo: 'Not recently stocked (NRS)',
  regsText: 'Heritage Fish Waters have special regulations. Check current Maine IFW fishing laws before fishing.',
  accessType: null,
  href: 'https://www.maine.gov/ifw/fishing-boating/fishing/',
  sourceName: 'MDIFW Heritage Fish Waters',
  sourceHref: 'https://example.com/heritage',
  sourceNote: 'MDIFW Heritage Fish Waters (Maine Stream Habitat Viewer, layer 13)',
}

test('ME dashboard rows map to fishing waters with coordinates and honest source', () => {
  const rows = buildMeDashboardWaterRows([launchRow, heritageRow])
  assert.equal(rows.length, 2)
  const launch = rows.find((row) => row.id === 'mef-boat_launch-42')
  assert.ok(launch)
  assert.equal(launch.type, 'boat_launch')
  assert.equal(launch.lat, 44.97)
  assert.equal(launch.lon, -70.65)
  assert.equal(launch.sourceName, 'Maine GeoLibrary boat launches')
  assert.equal(launch.note, launchRow.sourceNote)
  const heritage = rows.find((row) => row.id === 'mef-wild_trout-7')
  assert.ok(heritage)
  assert.equal(heritage.type, 'wild_trout')
  assert.equal(heritage.species, 'Brook trout (heritage code BKT)')
  assert.match(heritage.regsText ?? '', /Check current Maine IFW/)
})