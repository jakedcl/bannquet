import assert from 'node:assert/strict'
import test from 'node:test'
import { assembleFreshwaterRows } from '@/lib/fishing/freshwater-rows'
import type { VtDashboardRow } from '@/lib/fishing/vt-waters'

const vtAccess: VtDashboardRow = {
  id: 'vtf-fishing_access-1',
  gisKind: 'fishing_access',
  name: 'Morningside Access',
  water: 'Lake Hortonia',
  county: 'Rutland',
  town: 'Hubbardton',
  lat: 43.7,
  lon: -73.25,
  description: 'Boating/Fishing',
  accessType: 'Boating/Fishing',
  launch: 'Concrete',
  species: 'largemouth bass',
  regsText: null,
  status: null,
  sourceName: 'VT ANR tourism GIS (access sites)',
  sourceHref: 'https://anr.vermont.gov/maps-and-mapping/vt-anr-gis',
  featureHref: null,
  sourceNote: null,
}

test('Vermont lakes tab uses GIS access rows instead of a link-only lake row', () => {
  const listing = assembleFreshwaterRows('vt', 'lakes', {
    gauges: [],
    lakes: [],
    nyStocking: [],
    meStocking: [],
    nyDec: [],
    njWaters: [],
    meDashboard: [],
    nhWaters: [],
    ctDeep: [],
    ma: [],
    paPfbc: [],
    riDem: [],
    parking: [],
    vt: [vtAccess],
    stockingYear: null,
  })
  assert.equal(listing.rows.some((row) => row.linkOnly), false)
  assert.equal(listing.rows.some((row) => row.kind === 'Fishing access' && row.lat != null), true)
})

test('Vermont stocking tab still links out when no GIS stocking exists', () => {
  const listing = assembleFreshwaterRows('vt', 'stocking', {
    gauges: [],
    lakes: [],
    nyStocking: [],
    meStocking: [],
    nyDec: [],
    njWaters: [],
    meDashboard: [],
    nhWaters: [],
    ctDeep: [],
    ma: [],
    paPfbc: [],
    riDem: [],
    parking: [],
    vt: [vtAccess],
    stockingYear: null,
  })
  assert.equal(listing.rows.every((row) => row.kind === 'Stocking' && row.linkOnly), true)
})