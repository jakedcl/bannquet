import assert from 'node:assert/strict'
import test from 'node:test'
import { buildSaltwaterGisRows, buildShoreSpotRows } from '@/lib/fishing/fishing-waters'
import { nearestTideLink } from '@/lib/fishing/saltwater-tide-link'
import { assembleSaltwaterRows, readSaltwaterState, saltwaterHref } from '@/lib/fishing/saltwater-rows'
import { SHORE_SPOTS } from '@/lib/fishing/shore-spots'

test('saltwater state filter parses and builds href with station', () => {
  assert.equal(readSaltwaterState('nj'), 'nj')
  assert.equal(readSaltwaterState('bad'), 'all')
  assert.equal(saltwaterHref('nj', 'great-kills'), '/fishing/saltwater?state=nj&station=great-kills')
})

test('shore spots appear in NY filter with tide links', () => {
  const features: import('@/lib/fishing/saltwater-waters-gis').SaltwaterGisFeature[] = []
  const { rows } = assembleSaltwaterRows('ny', features)
  assert.ok(rows.length >= SHORE_SPOTS.length)
  const kills = rows.find((row) => row.id === 'shore-great-kills')
  assert.ok(kills)
  assert.equal(kills?.tide?.href, '/fishing/saltwater?station=great-kills')
})

test('GIS coastal access maps to fishing water rows with coordinates', () => {
  const [row] = buildSaltwaterGisRows([
    {
      type: 'Feature',
      id: 'njf-coastal_access-1',
      geometry: { type: 'Point', coordinates: [-74.0, 40.4] },
      properties: {
        kind: 'coastal_access',
        name: 'Sandy Hook',
        source: 'nj',
        href: 'https://dep.nj.gov/njfw/fishing/',
        objectId: '1',
        detail: 'Shore fishing',
        sourceNote: 'NJDEP saltwater',
        state: 'NJ',
      },
    },
  ])
  assert.equal(row.type, 'coastal_access')
  assert.equal(row.lat, 40.4)
  assert.equal(row.lon, -74.0)
})

test('Great Kills tide link stays on the saltwater board', () => {
  const spot = buildShoreSpotRows([SHORE_SPOTS[0]])[0]
  const link = nearestTideLink(spot.lat!, spot.lon!)
  assert.equal(link.external, false)
  assert.match(link.href, /great-kills/)
})