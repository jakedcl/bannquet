import assert from 'node:assert/strict'
import test from 'node:test'
import {
  coopsWaterLevelPredictedProvenance,
  curatedProvenance,
  formatFishingProvenance,
  nwsMarineProvenance,
  tidePredictionProvenance,
} from '@/lib/fishing/data-provenance'

test('formatFishingProvenance orders kind, source, station, distance, and as-of', () => {
  const line = formatFishingProvenance({
    kind: 'Measured',
    source: 'NOAA CO-OPS',
    stationId: '8518750',
    stationName: 'The Battery',
    milesAway: 12.4,
    asOf: '2025-12-01 14:00',
  })
  assert.match(line, /^Measured · NOAA CO-OPS · The Battery \(8518750\) · ~12\.4 mi away · as of/)
})
test('tide predictions are Predicted, not a Forecast', () => {
  assert.equal(tidePredictionProvenance('8519436', 'Great Kills Harbor').kind, 'Predicted')
  assert.equal(coopsWaterLevelPredictedProvenance('8531680', 'Sandy Hook').kind, 'Predicted')
  assert.match(formatFishingProvenance(tidePredictionProvenance('8519436', 'Great Kills Harbor')), /^Predicted · NOAA CO-OPS tide predictions/)
})

test('only NWS marine is a Forecast', () => {
  assert.equal(nwsMarineProvenance('New York Harbor').kind, 'Forecast')
})

test('curated rules say when they were last checked', () => {
  const line = formatFishingProvenance(curatedProvenance('NYS DEC recreational saltwater regulations', '2026-10-17'))
  assert.equal(line, 'Curated · NYS DEC recreational saltwater regulations · last checked 2026-10-17')
})
