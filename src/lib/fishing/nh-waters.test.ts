import assert from 'node:assert/strict'
import test from 'node:test'
import { buildNhWaterRows } from '@/lib/fishing/fishing-waters'
import type { NhDashboardRow } from '@/lib/fishing/nh-waters'

const sampleLake: NhDashboardRow = {
  id: 'nh-lake-1',
  kind: 'lake',
  name: 'Echo Lake',
  water: 'Echo Lake',
  county: 'Carroll',
  town: 'Conway',
  lat: 44.05,
  lon: -71.2,
  description: 'Turn at kiosk',
  accessType: 'shorebank',
  acres: '38',
  species: 'EBT (guide code)',
  launch: 'shorebank',
  note: 'Depth avg 12 ft, max 30 ft (NH guide)',
  stockingInfo: null,
  regsText: 'Stocked; trout pond',
  status: 'Coldwater fishery',
  sourceName: 'NH Fish & Game Freshwater Fishing Guide',
  sourceHref: 'https://www.wildlife.nh.gov/fishing',
  href: null,
  when: null,
  number: null,
}

const sampleAccess: NhDashboardRow = {
  id: 'nhf-boat_launch-9',
  kind: 'boat_launch',
  name: 'Meredith Town Ramp',
  water: 'Lake Winnipesaukee',
  county: 'Belknap',
  town: 'Meredith',
  lat: 43.66,
  lon: -71.5,
  description: 'Access: trailer · Boat ramp',
  accessType: 'Trailer ramp',
  acres: null,
  species: null,
  launch: 'Boat ramp',
  note: null,
  stockingInfo: null,
  regsText: null,
  status: 'Trailer ramp',
  sourceName: 'NH Fish & Game access sites',
  sourceHref: 'https://www.wildlife.nh.gov/fishing',
  href: 'https://www.wildlife.nh.gov/fishing-new-hampshire/fishing-licenses-laws-rules',
  when: null,
  number: null,
}

test('NH dashboard rows map to fishing water rows with coordinates and honest sources', () => {
  const rows = buildNhWaterRows([sampleLake, sampleAccess])
  assert.equal(rows.length, 2)
  const lake = rows.find((row) => row.type === 'lake')
  assert.equal(lake?.acres, '38')
  assert.equal(lake?.species, 'EBT (guide code)')
  assert.equal(lake?.sourceName, 'NH Fish & Game Freshwater Fishing Guide')
  assert.equal(lake?.lat, 44.05)
  const access = rows.find((row) => row.type === 'boat_launch')
  assert.equal(access?.launch, 'Boat ramp')
  assert.equal(access?.external, true)
})