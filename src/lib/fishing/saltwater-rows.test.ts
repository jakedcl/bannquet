import assert from 'node:assert/strict'
import test from 'node:test'
import { buildSaltwaterGisRows, buildShoreSpotRows } from '@/lib/fishing/fishing-waters'
import { nearestSensorWithin, nearestTideLink, nearestTideWithin, readingWithinCutoff } from '@/lib/fishing/saltwater-tide-link'
import { assembleSaltwaterRows, readSaltwaterState, saltwaterHref, SALTWATER_SPOT_TYPES } from '@/lib/fishing/saltwater-rows'
import { SHORE_SPOTS } from '@/lib/fishing/shore-spots'

test('saltwater state filter parses and builds href', () => {
  assert.equal(readSaltwaterState('nj'), 'nj')
  assert.equal(readSaltwaterState('bad'), 'all')
  assert.equal(saltwaterHref('nj'), '/fishing/saltwater?state=nj')
  assert.equal(saltwaterHref('all'), '/fishing/saltwater')
})

test('shore spots appear in NY filter with tide links', () => {
  const features: import('@/lib/fishing/saltwater-waters-gis').SaltwaterGisFeature[] = []
  const { rows } = assembleSaltwaterRows('ny', features)
  assert.ok(rows.length >= SHORE_SPOTS.length)
  const kills = rows.find((row) => row.id === 'shore-great-kills')
  assert.ok(kills)
  assert.equal(kills?.tide?.href, '/fishing/saltwater/station/great-kills')
  assert.equal(kills?.tide?.station, 'great-kills')
  assert.ok((kills?.tide?.miles ?? 99) < 5)
  // Great Kills Harbor is prediction-only; its temp and wind come from a live sensor station nearby.
  assert.equal(kills?.sensor?.station, 'sandy-hook')
  assert.ok((kills?.sensor?.miles ?? 0) > 5 && (kills?.sensor?.miles ?? 99) < 15)
})

test('the spots table holds spots, not tide stations, ocean areas, reefs or advisories', () => {
  const rows = buildSaltwaterGisRows([
    ['coastal_access', 'a'],
    ['tide_station', 'b'],
    ['ocean_fishing_area', 'c'],
    ['artificial_reef', 'd'],
    ['fish_consumption_advisory', 'e'],
    ['fishing_pier', 'f'],
  ].map(([kind, id]) => ({
    type: 'Feature' as const,
    id,
    geometry: { type: 'Point' as const, coordinates: [-74.0, 40.4] },
    properties: { kind, name: id, source: 'nj', href: 'https://example.test', objectId: id, state: 'NJ' },
  })) as import('@/lib/fishing/saltwater-waters-gis').SaltwaterGisFeature[])
  const spots = rows.filter((row) => SALTWATER_SPOT_TYPES.has(row.type)).map((row) => row.name)
  assert.deepEqual(spots.sort(), ['A', 'F'])
})

test('a spot beyond the cutoff shows no tide station or sensor', () => {
  // Mid-Atlantic, hundreds of miles from any Northeast station.
  assert.equal(nearestTideWithin(36, -60), null)
  assert.equal(nearestSensorWithin(36, -60), null)
  assert.ok(nearestTideLink(36, -60).miles > 15)
})

test('a borrowed reading is dropped past the cutoff and kept at or under it', () => {
  assert.equal(readingWithinCutoff({ milesAway: 15.1 }), null)
  assert.deepEqual(readingWithinCutoff({ milesAway: 15 }), { milesAway: 15 })
  assert.deepEqual(readingWithinCutoff({ milesAway: null }), { milesAway: null })
  assert.equal(readingWithinCutoff(null), null)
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
  assert.match(link.href, /\/station\/great-kills/)
})