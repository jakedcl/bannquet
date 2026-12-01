import assert from 'node:assert/strict'
import test from 'node:test'
import { assembleFreshwaterRows } from '@/lib/fishing/freshwater-rows'
import type { MaDashboardRow } from '@/lib/fishing/ma-waters'

const maRow: MaDashboardRow = {
  id: 'maf-stocked_water-42',
  gisKind: 'stocked_water',
  name: 'WALDEN POND',
  water: 'Lincoln, MA',
  town: 'Lincoln',
  lat: 42.44,
  lon: -71.34,
  description: 'Stocked Jan 2, 2026 (earliest this season) · Spring water',
  accessType: null,
  launch: null,
  stockingInfo: 'Stocked Jan 2, 2026 (earliest this season) · Spring water',
  status: 'Stocked this season',
  sourceName: 'MassWildlife trout stocking map',
  sourceHref: 'https://www.mass.gov/info-details/trout-stocking-report',
  featureHref: 'https://www.mass.gov/info-details/trout-stocking-report',
  sourceNote: 'MassWildlife trout stocking map (current season)',
}

const maAccess: MaDashboardRow = {
  id: 'maf-boat_launch-7',
  gisKind: 'boat_launch',
  name: 'BARTONS COVE',
  water: 'Gill, MA',
  town: 'Gill',
  lat: 42.62,
  lon: -72.55,
  description: 'Boat Launch · Concrete ramp · Parking: 30',
  accessType: 'Boat Launch',
  launch: 'Concrete ramp',
  stockingInfo: null,
  status: 'Boat Launch',
  sourceName: 'MassWildlife Office of Fishing & Boating Access (MassGIS)',
  sourceHref: 'https://www.mass.gov/info-details/massgis-data-downloads',
  featureHref: 'https://www.mass.gov/orgs/division-of-marine-fisheries',
  sourceNote: 'MassWildlife Office of Fishing & Boating Access (layer dated May 2026)',
}

test('MA stocking tab lists stocked and planned waters, not link-only', () => {
  const planned: MaDashboardRow = {
    ...maRow,
    id: 'maf-stocking_planned-9',
    gisKind: 'stocking_planned',
    name: 'HOPEDALE POND',
    status: 'On plan, not yet stocked',
    stockingInfo: 'On this season\'s plan, not yet stocked · Spring water',
  }
  const listing = assembleFreshwaterRows('ma', 'stocking', {
    gauges: [],
    lakes: [],
    nyStocking: [],
    meStocking: [],
    nyDec: [],
    njWaters: [],
    meDashboard: [],
    nhWaters: [],
    ctDeep: [],
    ma: [maRow, planned],
    paPfbc: [],
    riDem: [],
    parking: [],
    vt: [],
    stockingYear: null,
  })
  assert.ok(listing.rows.some((row) => row.id === maRow.id && row.kind === 'Stocked water'))
  assert.ok(listing.rows.some((row) => row.kind === 'Planned stocking'))
  assert.equal(listing.rows.filter((row) => row.linkOnly).length, 0)
})

test('MA lakes tab shows OFBA access with coordinates', () => {
  const listing = assembleFreshwaterRows('ma', 'lakes', {
    gauges: [],
    lakes: [],
    nyStocking: [],
    meStocking: [],
    nyDec: [],
    njWaters: [],
    meDashboard: [],
    nhWaters: [],
    ctDeep: [],
    ma: [maAccess],
    paPfbc: [],
    riDem: [],
    parking: [],
    vt: [],
    stockingYear: null,
  })
  const [row] = listing.rows
  assert.equal(row?.kind, 'Boat launch')
  assert.equal(row?.lat, 42.62)
  assert.equal(row?.launch, 'Concrete ramp')
  assert.equal(listing.rows.filter((row) => row.linkOnly).length, 0)
})