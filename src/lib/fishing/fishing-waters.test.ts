import assert from 'node:assert/strict'
import test from 'node:test'
import {
  buildLakeRows,
  buildMeDashboardWaterRows,
  buildNyDecWaterRows,
  buildNyStockingRows,
  FISHING_WATER_TYPE_LABEL,
} from '@/lib/fishing/fishing-waters'
import type { MeDashboardRow } from '@/lib/fishing/me-waters-dashboard'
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

test('ME GIS kinds use table labels', () => {
  const row: MeDashboardRow = {
    id: 'mef-coastal_access-1',
    kind: 'coastal_access',
    name: 'Popham Beach',
    water: 'Phippsburg, ME',
    county: null,
    town: 'Phippsburg',
    lat: 43.75,
    lon: -69.8,
    description: null,
    status: 'Fishing listed on site',
    species: null,
    stockingInfo: null,
    regsText: null,
    accessType: 'Fishing access',
    href: 'https://example.com',
    sourceName: 'Maine coastal public access (Apr 2026)',
    sourceHref: 'https://example.com/coastal',
    sourceNote: 'Coastal note',
  }
  const [built] = buildMeDashboardWaterRows([row])
  assert.equal(built.type, 'coastal_access')
  assert.equal(FISHING_WATER_TYPE_LABEL.coastal_access, 'Coastal access')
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