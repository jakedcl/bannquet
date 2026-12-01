import assert from 'node:assert/strict'
import test from 'node:test'
import { pickMarineZone, sensorOrder } from '@/lib/fishing/marine'
import { resolveSaltwaterPlace } from '@/lib/fishing/saltwater-place'

test('Great Kills is the default, and each legacy slug keeps its CO-OPS id', () => {
  assert.equal(resolveSaltwaterPlace(undefined).id, '8519436')
  assert.equal(resolveSaltwaterPlace('nope').slug, 'great-kills')
  assert.equal(resolveSaltwaterPlace('st-george').id, '8519112')
  assert.equal(resolveSaltwaterPlace('bergen-point').id, '8519483')
  assert.equal(resolveSaltwaterPlace('princes-bay').id, '8519726')
  assert.equal(resolveSaltwaterPlace('sandy-hook').id, '8531680')
})

test('a land forecast zone is skipped for the marine zone', () => {
  assert.equal(pickMarineZone([
    'https://api.weather.gov/zones/forecast/NYZ074',
    'https://api.weather.gov/zones/forecast/ANZ338',
  ]), 'https://api.weather.gov/zones/forecast/ANZ338')
})

test('nearest water-temp sensor prefers catalog stations with readings', () => {
  const order = sensorOrder(40.5433, -74.14, '8519436')
  assert.ok(order.length >= 1)
  assert.match(order[0], /^\d+$/)
})