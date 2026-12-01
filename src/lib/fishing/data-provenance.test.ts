import assert from 'node:assert/strict'
import test from 'node:test'
import { formatFishingProvenance } from '@/lib/fishing/data-provenance'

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