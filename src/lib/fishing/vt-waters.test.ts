import assert from 'node:assert/strict'
import test from 'node:test'
import { buildVtWaterRows } from '@/lib/fishing/fishing-waters'
import type { VtDashboardRow } from '@/lib/fishing/vt-waters'

const sample: VtDashboardRow = {
  id: 'vtf-fishing_access-42',
  gisKind: 'fishing_access',
  name: 'Battenkill Access',
  water: 'Battenkill River',
  county: 'Bennington',
  town: 'Arlington',
  lat: 43.05,
  lon: -73.2,
  description: 'Boating/Fishing · Concrete ramp',
  accessType: 'Boating/Fishing',
  launch: 'Concrete',
  species: 'brook trout, brown trout',
  regsText: null,
  status: null,
  sourceName: 'VT ANR tourism GIS (access sites)',
  sourceHref: 'https://anr.vermont.gov/maps-and-mapping/vt-anr-gis',
  featureHref: null,
  sourceNote: null,
}

test('VT access rows keep coordinates, species, ramp and source label', () => {
  const [row] = buildVtWaterRows([sample])
  assert.equal(row.id, 'vtf-fishing_access-42')
  assert.equal(row.lat, 43.05)
  assert.equal(row.species, 'brook trout, brown trout')
  assert.equal(row.launch, 'Concrete')
  assert.equal(row.accessType, 'Boating/Fishing')
  assert.equal(row.sourceName, 'VT ANR tourism GIS (access sites)')
  assert.equal(row.type, 'fishing_access')
})

test('VT wild trout row maps status from trout class', () => {
  const wild: VtDashboardRow = {
    ...sample,
    id: 'vtf-wild_trout-9',
    gisKind: 'wild_trout',
    name: 'Wild Brook Trout Only',
    water: null,
    description: 'Wild Brook Trout Only',
    status: 'Wild Brook Trout Only',
    species: null,
    accessType: null,
    launch: null,
    sourceName: 'VT ANR Fish & Wildlife Atlas',
  }
  const [row] = buildVtWaterRows([wild])
  assert.equal(row.status, 'Wild Brook Trout Only')
  assert.equal(row.type, 'wild_trout')
})