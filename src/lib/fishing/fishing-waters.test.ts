import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildCtWaterRows,
  buildLakeRows,
  buildMeDashboardWaterRows,
  buildNyDecWaterRows,
  buildNyStockingRows,
  buildRiWaterRows,
  FISHING_WATER_TYPE_LABEL,
} from '@/lib/fishing/fishing-waters'
import type { RiDashboardRow } from '@/lib/fishing/ri-waters-dem'
import type { MeDashboardRow } from '@/lib/fishing/me-waters-dashboard'
import type { CtDashboardRow } from '@/lib/fishing/ct-waters-deep'
import type { FishingLake } from '@/lib/fishing/lakes'
import type { NyDecDashboardRow } from '@/lib/fishing/ny-waters-dec'
import type { ActualStocking } from '@/lib/fishing/stocking'
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry'

const lake: FishingLake = {
  id: 'ulster-ashokan',
  name: 'ASHOKAN RESERVOIR',
  county: 'Ulster',
  acres: '5900',
  species: 'Walleye',
  launch: 'Boat launch',
  note: 'Electric motors only',
  lat: 41.95,
  lon: -74.2,
}

test('lake rows keep acres, comments and coordinates from Open Data', () => {
  const [row] = buildLakeRows([lake], 'ny', 'NY')
  assert.equal(row.name, 'Ashokan Reservoir')
  assert.equal(row.acres, '5900')
  assert.equal(row.note, 'Electric motors only')
  assert.equal(row.lat, 41.95)
  assert.equal(row.type, 'lake')
  assert.equal(FISHING_WATER_TYPE_LABEL.lake, 'Lake')
})

test('stocking rows keep county and town when located', () => {
  const stock: ActualStocking = {
    id: '1',
    county: 'Ulster',
    town: 'Olive',
    waterbody: 'ESOPUS CREEK',
    when: 'April 2025',
    number: '1000',
    species: 'Brown trout',
  }
  const [row] = buildNyStockingRows([stock], '2025', () => ({ lat: 42.1, lon: -74.3 }))
  assert.equal(row.county, 'Ulster')
  assert.equal(row.town, 'Olive')
  assert.equal(row.stockingInfo, 'April 2025')
})

test('DEC dashboard rows map stocking and regulation text', () => {
  const dec: NyDecDashboardRow = {
    id: 'ny-trout-99',
    kind: 'trout_stream',
    name: 'Beaver Kill',
    water: 'Beaver Kill',
    county: null,
    town: null,
    lat: 41.9,
    lon: -74.9,
    description: 'Wild reach',
    accessType: null,
    photoHref: null,
    sourceHref: 'https://www.dec.ny.gov/outdoor/fishing.html',
    stockingInfo: 'Stocked: Spring, 2,400 brown trout',
    regsText: 'Artificial lures only',
    status: 'Wild-Quality',
  }
  const [row] = buildNyDecWaterRows([dec])
  assert.equal(row.stockingInfo, 'Stocked: Spring, 2,400 brown trout')
  assert.equal(row.regsText, 'Artificial lures only')
  assert.equal(row.type, 'trout_stream')
})

test('CT coastal rows use coastal_access type with coordinates', () => {
  const coastal: CtDashboardRow = {
    id: 'ctf-coastal_access-2',
    kind: 'coastal_access',
    name: 'Hammonasset',
    county: null,
    town: 'Madison',
    lat: 41.27,
    lon: -72.52,
    sourceHref: 'https://portal.ct.gov/deep/fishing',
    stockingInfo: null,
    regsText: null,
    status: 'Fee: Yes',
    description: 'Madison, CT',
    accessType: 'Coastal public access',
    launch: null,
    when: null,
    species: null,
  }
  const [row] = buildCtWaterRows([coastal])
  assert.equal(row.type, 'coastal_access')
  assert.equal(FISHING_WATER_TYPE_LABEL.coastal_access, 'Coastal access')
  assert.equal(row.lon, -72.52)
})

test('RI rows expose coastal access as its own type label', () => {
  const coastal: RiDashboardRow = {
    id: 'rif-coastal_access-3',
    kind: 'coastal_access',
    name: 'Scarborough State Beach',
    water: 'Narragansett, RI',
    town: 'Narragansett',
    lat: 41.36,
    lon: -71.47,
    description: 'Shore access: path',
    accessType: 'path',
    stockingInfo: null,
    species: null,
    acres: null,
    launch: null,
    status: 'path',
    sourceHref: 'https://dem.ri.gov/natural-resources-bureau/fish-wildlife',
    sourceName: 'RI DEM CRMC shoreline access (same map)',
  }
  const [row] = buildRiWaterRows([coastal])
  assert.equal(FISHING_WATER_TYPE_LABEL.coastal_access, 'Coastal access')
  assert.equal(row.type, 'coastal_access')
})

test('ME GIS kinds use table labels', () => {
  const row: MeDashboardRow = {
    id: 'mef-fish_consumption_advisory-1',
    kind: 'fish_consumption_advisory',
    name: 'PFAS advisory',
    water: null,
    county: null,
    town: null,
    lat: 44.0,
    lon: -70.0,
    description: null,
    status: 'Do not eat fish from this area',
    species: null,
    stockingInfo: null,
    regsText: null,
    accessType: null,
    href: 'https://example.com',
    sourceName: 'Maine PFAS Do Not Eat Advisory Area',
    sourceHref: 'https://example.com',
    sourceNote: 'PFAS note',
  }
  const [built] = buildMeDashboardWaterRows([row])
  assert.equal(built.type, 'fish_consumption_advisory')
  assert.equal(FISHING_WATER_TYPE_LABEL.fish_consumption_advisory, 'Fish advisory')
})

test('geometry helper picks midpoint on a line', () => {
  const point = locationFromGeometry({
    type: 'LineString',
    coordinates: [
      [-74.4, 41.8],
      [-74.2, 42.0],
    ],
  })
  assert.ok(point)
  assert.equal(point.lat.toFixed(1), '41.9')
  assert.equal(point.lon.toFixed(1), '-74.3')
})