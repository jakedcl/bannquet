import assert from 'node:assert/strict'
import test from 'node:test'
import { adviceFor } from '@/lib/fishing/advisories'
import { nearestTideStation, SHORE_SPOTS, shoreSpot } from '@/lib/fishing/shore-spots'

test('Staten Island spots link to the nearest NOAA tide station in the catalog', () => {
  assert.equal(SHORE_SPOTS.length, 13)
  assert.equal(nearestTideStation(shoreSpot('great-kills')!).id, '8519436')
  assert.equal(nearestTideStation(shoreSpot('conference-house')!).id, '8531232')
  assert.equal(nearestTideStation(shoreSpot('faber-park')!).id, '8519483')
  assert.equal(nearestTideStation(shoreSpot('st-george')!).id, '8530985')
  assert.equal(nearestTideStation(shoreSpot('mount-loretto')!).id, '8519726')
})

test('Arthur Kill and Kill Van Kull stripers are do not eat', () => {
  const striper = adviceFor('kills').find((row) => row.fish === 'Striped bass')
  assert.equal(striper?.general, 'Do not eat')
  assert.equal(striper?.sensitive, 'Do not eat')
})