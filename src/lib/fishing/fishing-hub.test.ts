import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { hubRiverRows, sensorReadingDetail, stockingHeadlines, tideExtremesToday } from '@/lib/fishing/fishing-hub'
import type { WaterReading } from '@/lib/fishing/marine'
import { resolveSaltwaterPlace, saltwaterConditionsHref } from '@/lib/fishing/saltwater-place'
import type { GaugeView } from '@/lib/fishing/readings'
import type { ActualStocking } from '@/lib/fishing/stocking'
import type { TideExtreme } from '@/lib/fishing/tides'
import { zonedStamp } from '@/lib/fishing/clock'

function gauge(site: string, flow: string, trend: string | null = null): GaugeView {
  return {
    site,
    name: `ESOPUS CREEK AT ALLABEN NY`,
    region: 'Catskills',
    county: null,
    state: 'NY',
    lat: 42,
    lon: -74,
    flow,
    flowNote: null,
    trend,
    height: null,
    heightNote: null,
    temp: null,
    tempNote: null,
    flowState: 'value',
    heightState: 'no-reading',
    tempState: 'no-reading',
    updatedAt: null,
    tempAt: null,
    status: null,
    usgsHref: `https://example.com/${site}`,
  }
}

describe('tideExtremesToday', () => {
  it('keeps only extremes on the Eastern date of now', () => {
    const now = zonedStamp('2026-06-15T14:00:00')
    const dayStart = zonedStamp('2026-06-15T06:12:00')
    const otherDay = zonedStamp('2026-06-16T06:45:00')
    const extremes: TideExtreme[] = [
      { time: dayStart, kind: 'L', feet: 0.4 },
      { time: zonedStamp('2026-06-15T12:30:00'), kind: 'H', feet: 4.2 },
      { time: otherDay, kind: 'L', feet: 0.3 },
    ]
    const today = tideExtremesToday(extremes, now)
    assert.equal(today.length, 2)
    assert.match(today[0].label, /Low/)
    assert.match(today[1].label, /High/)
  })
})

describe('hubRiverRows', () => {
  it('prefers gauges that have a flow verdict', () => {
    const medians = { a: 100, b: 100 }
    const rows = hubRiverRows([gauge('a', '180', '2'), gauge('b', '95', '0')], medians, 1)
    assert.equal(rows.length, 1)
    assert.equal(rows[0].site, 'a')
    assert.match(rows[0].detail, /High|Normal|Low/)
  })
})

describe('sensorReadingDetail', () => {
  it('notes when a reading comes from a distant sensor', () => {
    const reading: WaterReading = {
      fahrenheit: 62,
      at: '2026-06-01',
      stationName: 'Sandy Hook',
      stationId: '8531680',
      milesAway: 4.2,
    }
    assert.match(sensorReadingDetail(reading) ?? '', /4\.2 mi away/)
  })
})

describe('fishing hub saltwater station param', () => {
  it('defaults to Great Kills when station is missing or invalid', () => {
    assert.equal(resolveSaltwaterPlace(undefined).id, '8519436')
    assert.equal(resolveSaltwaterPlace('nope').id, '8519436')
  })

  it('builds saltwater board links that carry the chosen station', () => {
    const sandy = resolveSaltwaterPlace('sandy-hook')
    assert.equal(saltwaterConditionsHref(sandy), '/fishing/saltwater/station/sandy-hook')
    const portland = resolveSaltwaterPlace('8418150')
    assert.equal(saltwaterConditionsHref(portland), '/fishing/saltwater/station/portland')
  })
})

describe('stockingHeadlines', () => {
  it('dedupes waterbodies from the end of the list', () => {
    const rows: ActualStocking[] = [
      { id: '1', county: 'A', town: null, waterbody: 'Alpha Pond', when: 'May 2026', number: null, species: 'Brook' },
      { id: '2', county: 'A', town: null, waterbody: 'Alpha Pond', when: 'June 2026', number: null, species: 'Brown' },
      { id: '3', county: 'B', town: null, waterbody: 'Beta Brook', when: 'June 2026', number: null, species: 'Brook' },
    ]
    const headlines = stockingHeadlines(rows, 4)
    assert.equal(headlines.length, 2)
    assert.equal(headlines[0].waterbody, 'Beta Brook')
    assert.equal(headlines[1].waterbody, 'Alpha Pond')
    assert.equal(headlines[1].when, 'June 2026')
  })
})