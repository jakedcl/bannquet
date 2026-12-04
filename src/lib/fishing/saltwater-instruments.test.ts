import assert from 'node:assert/strict'
import test from 'node:test'
import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog'
import { instrumentKind, instrumentStatement, instrumentSubtitle } from '@/lib/fishing/saltwater-instruments'
import { placeFromCatalog, stationFromParam, saltwaterConditionsHref } from '@/lib/fishing/saltwater-place'

test('Great Kills Harbor is a prediction point, Sandy Hook is a live gauge', () => {
  const greatKills = placeFromCatalog('8519436')!
  assert.equal(instrumentKind(greatKills.live), 'prediction_only')
  assert.equal(instrumentSubtitle(instrumentKind(greatKills.live)), 'NOAA tide prediction point')
  assert.match(instrumentStatement(greatKills.live), /^Prediction only: NOAA lists no live instrument/)

  const sandyHook = placeFromCatalog('8531680')!
  assert.equal(instrumentKind(sandyHook.live), 'live_gauge')
  assert.match(instrumentStatement(sandyHook.live), /^Live gauge:/)
})

test('most catalog stations are prediction-only and a live water-temp sensor implies live instruments', () => {
  const predictionOnly = COOPS_NE_TIDE_CATALOG.filter((station) => instrumentKind(station.live) === 'prediction_only')
  assert.ok(predictionOnly.length > COOPS_NE_TIDE_CATALOG.length / 2)
  for (const station of COOPS_NE_TIDE_CATALOG) {
    if (station.waterTemp) assert.notEqual(instrumentKind(station.live), 'prediction_only', station.id)
  }
})

test('station links use the station route and unknown stations are not silently defaulted', () => {
  const place = stationFromParam('great-kills')!
  assert.equal(saltwaterConditionsHref(place), '/fishing/saltwater/station/great-kills')
  assert.equal(stationFromParam('8418150')?.state, 'ME')
  assert.equal(stationFromParam('nope'), null)
  assert.equal(stationFromParam(undefined), null)
})
