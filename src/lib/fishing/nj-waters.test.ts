import assert from 'node:assert/strict'
import test from 'node:test'
import { buildNjWaterRows } from '@/lib/fishing/fishing-waters'
import { njScheduleLakeRows, njScheduleStreamRows, type NjDashboardRow } from '@/lib/fishing/nj-waters'

test('stocking schedule joins lake and stream IDs to coordinates', () => {
  const lakes = new Map([
    [
      50,
      {
        name: 'Lake Hopatcong',
        lat: 40.95,
        lon: -74.65,
        acres: '2,500 acres',
        regsText: null,
      },
    ],
  ])
  const lakeRows = njScheduleLakeRows(lakes, [
    { OBJECTID: 1, LAKE_ID: 50, PERIOD: 'FALL', DATES: '11/18/2025', NUM_TROUT: 280 },
  ])
  assert.equal(lakeRows.length, 1)
  assert.equal(lakeRows[0]?.name, 'Lake Hopatcong')
  assert.equal(lakeRows[0]?.when, 'FALL · 11/18/2025')
  assert.equal(lakeRows[0]?.number, '280')
  assert.equal(lakeRows[0]?.lat, 40.95)

  const streams = new Map([
    [
      12,
      {
        name: 'Pequest River',
        lat: 40.88,
        lon: -74.82,
        regsText: null,
        stockingInfo: 'On NJ trout stocking list',
      },
    ],
  ])
  const streamRows = njScheduleStreamRows(streams, [
    { OBJECTID: 2, STREAM_ID: 12, PERIOD: 'SPRING', DATES: '3/25/2025', NUM_TROUT: 600 },
  ])
  assert.equal(streamRows.length, 1)
  assert.equal(streamRows[0]?.name, 'Pequest River')

  assert.equal(njScheduleLakeRows(lakes, [{ OBJECTID: 3, LAKE_ID: 999, PERIOD: 'SPRING', DATES: '4/1', NUM_TROUT: 100 }]).length, 0)
  assert.equal(njScheduleStreamRows(streams, [{ OBJECTID: 4, STREAM_ID: 12, PERIOD: '', DATES: '', NUM_TROUT: 0 }]).length, 0)
})

test('NJ dashboard rows map to fishing water rows with source labels', () => {
  const sample: NjDashboardRow = {
    id: 'njf-stocked_lake-1',
    kind: 'lake',
    name: 'Clinton Reservoir',
    water: 'Clinton Reservoir',
    county: 'Hunterdon',
    town: null,
    lat: 40.7,
    lon: -74.9,
    description: 'On NJ trout stocking list',
    accessType: null,
    photoHref: null,
    sourceHref: 'https://example.com/stocked',
    sourceName: 'NJDEP trout stocked waters (Feb 2022)',
    stockingInfo: 'On NJ trout stocking list',
    regsText: null,
    status: '120 acres',
    acres: '120 acres',
    when: null,
    number: null,
    href: 'https://example.com/stocked',
  }
  const [row] = buildNjWaterRows([sample])
  assert.equal(row.sourceName, 'NJDEP trout stocked waters (Feb 2022)')
  assert.equal(row.lat, 40.7)
  assert.equal(row.linkOnly, false)
  assert.equal(row.acres, '120 acres')
})