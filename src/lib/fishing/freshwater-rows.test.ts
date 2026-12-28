import assert from 'node:assert/strict'
import test from 'node:test'
import { assembleFreshwaterRows, freshwaterLayout } from '@/lib/fishing/freshwater-rows'
import type { RiDashboardRow } from '@/lib/fishing/ri-waters-dem'
import type { FishingLake } from '@/lib/fishing/lakes'
import type { MaineStockingRow } from '@/lib/fishing/maine-stocking'
import type { GaugeView } from '@/lib/fishing/readings'
import type { ActualStocking } from '@/lib/fishing/stocking'
import type { NhDashboardRow } from '@/lib/fishing/nh-waters'

function gauge(overrides: Partial<GaugeView> & Pick<GaugeView, 'site' | 'name' | 'state'>): GaugeView {
  return {
    region: 'Catskills',
    county: 'Ulster',
    lat: null,
    lon: null,
    flow: '120 cfs',
    flowNote: null,
    trend: null,
    height: null,
    heightNote: null,
    temp: '55.0 °F',
    tempNote: null,
    flowState: 'value',
    heightState: 'no-reading',
    tempState: 'value',
    updatedAt: null,
    tempAt: null,
    status: null,
    usgsHref: 'https://example.com',
    verdict: 'High, 2x normal, rising',
    ...overrides,
  }
}

const lake: FishingLake = {
  id: 'ulster-ashokan',
  name: 'ASHOKAN RESERVOIR',
  county: 'Ulster',
  acres: '1',
  species: 'Walleye',
  launch: 'Boat launch',
  note: null,
  lat: null,
  lon: null,
}

const nyStock: ActualStocking = {
  id: '2025-eso-1',
  county: 'Ulster',
  town: 'Olive',
  waterbody: 'ESOPUS CREEK',
  when: 'April 2025',
  number: '1000',
  species: 'Brown trout',
}

const meStock: MaineStockingRow = {
  date: '9/22/2026',
  county: 'Piscataquis',
  water: 'ABOL P',
  town: 'T2 R9',
  species: 'BROOK TROUT',
  quantity: '675',
  sizeInches: '8',
}

test('all states and all types share one list, with links where a state has no table', () => {
  const listing = assembleFreshwaterRows('all', 'all', {
    gauges: [
      gauge({ site: '01445500', name: 'PEQUEST RIVER AT PEQUEST NJ', state: 'New Jersey', region: 'New Jersey', lat: 40.8, lon: -74.9 }),
      gauge({ site: '01400000', name: 'BEAVER KILL AT COOKS FALLS NY', state: 'New York', lat: 42.0, lon: -74.5 }),
    ],
    lakes: [lake],
    nyStocking: [nyStock],
    meStocking: [meStock],
    nyDec: [],
    njWaters: [],
    meDashboard: [],
    nhWaters: [],
    ctDeep: [],
    ma: [],
    paPfbc: [],
    riDem: [],
    parking: [],
    vt: [],
    stockingYear: '2025',
  })
  const kinds = listing.rows.map((row) => `${row.stateLabel}:${row.kind}:${row.name}`)
  assert.ok(kinds.includes('NJ:River:Pequest River at Pequest'))
  assert.ok(kinds.includes('NY:River:Beaver Kill at Cooks Falls'))
  assert.ok(kinds.includes('NY:Lake:Ashokan Reservoir'))
  assert.ok(kinds.includes('NY:Stocking:Esopus Creek'))
  // Listed without a pin when no catalog water in its county matches, like New York.
  assert.ok(kinds.includes('ME:Stocking:Abol P'))
  assert.equal(listing.rows.find((row) => row.name === 'Abol P')?.lat, null)
  assert.ok(listing.rows.some((row) => row.stateCode === 'vt' && row.kind === 'Lake' && row.external && row.href))
  assert.ok(listing.rows.some((row) => row.stateCode === 'nj' && row.kind === 'Stocking' && row.external))
  assert.equal(listing.rows.some((row) => row.stateCode === 'ny' && row.kind === 'Stocking' && row.external), false)
  assert.equal(listing.sourceLinks.some((link) => link.href.includes('e52k-ymww')), true)
  const pequest = listing.rows.find((row) => row.site === '01445500')
  assert.equal(pequest?.status, 'High, 2x normal, rising')
  assert.equal(pequest?.flow, '120 cfs')
  assert.equal(pequest?.temp, '55.0 °F')
  assert.equal(pequest?.href, '/fishing/01445500')
  const ashokan = listing.rows.find((row) => row.name === 'Ashokan Reservoir')
  assert.equal(ashokan?.status, 'Walleye')
  assert.equal(ashokan?.species, 'Walleye')
  assert.equal(ashokan?.launch, 'Boat launch')
  assert.equal(ashokan?.href, null)
  const esopus = listing.rows.find((row) => row.name === 'Esopus Creek')
  assert.equal(esopus?.status, 'April 2025')
  assert.equal(esopus?.number, '1000')
  const vermont = listing.rows.find((row) => row.stateCode === 'vt' && row.kind === 'Lake')
  assert.equal(vermont?.status, 'Link only')
  assert.equal(vermont?.linkOnly, true)
  assert.equal(freshwaterLayout('all', 'rivers'), 'summary')
  assert.equal(freshwaterLayout('ny', 'all'), 'summary')
  assert.equal(freshwaterLayout('nj', 'rivers'), 'summary')
  assert.equal(freshwaterLayout('ny', 'rivers'), 'summary')
  assert.equal(freshwaterLayout('pa', 'rivers'), 'summary')
  assert.equal(freshwaterLayout('ny', 'lakes'), 'Lake')
  assert.equal(freshwaterLayout('me', 'stocking'), 'Stocking')
  assert.equal(freshwaterLayout('me', 'rivers'), 'summary')
  assert.equal(freshwaterLayout('ct', 'rivers'), 'summary')
})

test('Connecticut GIS rows replace stocking PDF link when loaded', () => {
  const ctStream: import('@/lib/fishing/ct-waters-deep').CtDashboardRow = {
    id: 'ctf-stocked_stream-99',
    kind: 'stocking_stream',
    name: 'Housatonic River',
    county: 'Litchfield',
    town: 'Cornwall',
    lat: 41.8,
    lon: -73.35,
    sourceHref: 'https://portal.ct.gov/deep/fishing',
    stockingInfo: 'Last stocked Mar 1, 2026 (per DEEP data)',
    regsText: null,
    status: 'Last stocked Mar 1, 2026',
    description: null,
    accessType: null,
    launch: null,
    when: 'Mar 1, 2026',
    species: 'Trout',
  }
  const listing = assembleFreshwaterRows('ct', 'stocking', {
    gauges: [],
    lakes: [],
    nyStocking: [],
    meStocking: [],
    nyDec: [],
    njWaters: [],
    meDashboard: [],
    nhWaters: [],
    ctDeep: [ctStream],
    ma: [],
    paPfbc: [],
    riDem: [],
    parking: [],
    vt: [],
    stockingYear: null,
  })
  assert.equal(listing.rows.length, 1)
  assert.equal(listing.rows[0]?.kind, 'Stocking')
  assert.equal(listing.rows[0]?.lat, 41.8)
  assert.equal(listing.rows.some((row) => row.linkOnly), false)
})

const nhLake: NhDashboardRow = {
  id: 'nh-lake-99',
  kind: 'lake',
  name: 'Sunapee',
  water: 'Sunapee',
  county: 'Sullivan',
  town: 'Newbury',
  lat: 43.38,
  lon: -72.07,
  description: null,
  accessType: 'boat launch',
  acres: '120',
  species: null,
  launch: 'boat launch',
  note: null,
  stockingInfo: null,
  regsText: null,
  status: 'Coldwater fishery',
  sourceName: 'NH Fish & Game Freshwater Fishing Guide',
  sourceHref: 'https://www.wildlife.nh.gov/fishing',
  href: null,
  when: null,
  number: null,
}

test('NH lakes tab uses GIS rows instead of link-only placeholders', () => {
  const lakes = assembleFreshwaterRows('nh', 'lakes', {
    gauges: [],
    lakes: [],
    nyStocking: [],
    meStocking: [],
    nyDec: [],
    njWaters: [],
    meDashboard: [],
    nhWaters: [nhLake],
    ctDeep: [],
    ma: [],
    paPfbc: [],
    riDem: [],
    parking: [],
    vt: [],
    stockingYear: null,
  })
  assert.equal(lakes.rows.some((row) => row.name === 'Sunapee' && row.lat === 43.38), true)
  assert.equal(lakes.rows.some((row) => row.linkOnly), false)
})

test('a state with only link-outs still has rows, and a rivers-only filter keeps a links section', () => {
  const lakes = assembleFreshwaterRows('vt', 'lakes', { gauges: [], lakes: [], nyStocking: [], meStocking: [], nyDec: [], njWaters: [], meDashboard: [], nhWaters: [], ctDeep: [], ma: [], paPfbc: [], riDem: [], parking: [], vt: [], stockingYear: null })
  assert.equal(lakes.rows.length > 0, true)
  assert.equal(lakes.rows.every((row) => row.external && row.kind === 'Lake' && row.stateCode === 'vt'), true)
  assert.equal(lakes.rows.every((row) => row.lat == null && row.lon == null), true)
  assert.deepEqual(lakes.emptyLinks, [])

  const rivers = assembleFreshwaterRows('nh', 'rivers', { gauges: [], lakes: [], nyStocking: [], meStocking: [], nyDec: [], njWaters: [], meDashboard: [], nhWaters: [], ctDeep: [], ma: [], paPfbc: [], riDem: [], parking: [], vt: [], stockingYear: null })
  assert.deepEqual(rivers.rows, [])
  assert.equal(rivers.emptyLinks.length > 0, true)
})

test('Pennsylvania PFBC rows appear on state filters and drop link-only stocking', () => {
  const paRow: import('@/lib/fishing/pa-waters-pfbc').PaPfbcDashboardRow = {
    id: 'paf-stocked_stream-26-9',
    gisKind: 'stocked_stream',
    name: 'Bushkill Creek',
    water: 'Bushkill Creek',
    county: 'Northampton',
    town: null,
    lat: 40.7,
    lon: -75.2,
    description: 'On the 2026 trout stocking list',
    accessType: null,
    stockingInfo: 'On the 2026 trout stocking list',
    regsText: null,
    sourceHref: 'https://www.pa.gov/agencies/fishandboat/fishing',
    sourceName: 'PASDA PAFishBoat',
    sourceNote: null,
    status: 'On stocking list',
    acres: null,
    href: null,
  }
  const stocked = assembleFreshwaterRows('pa', 'stocking', {
    gauges: [],
    lakes: [],
    nyStocking: [],
    meStocking: [],
    nyDec: [],
    njWaters: [],
    meDashboard: [],
    nhWaters: [],
    ctDeep: [],
    ma: [],
    paPfbc: [paRow],
    riDem: [],
    parking: [],
    vt: [],
    stockingYear: null,
  })
  assert.equal(stocked.rows.length, 1)
  assert.equal(stocked.rows[0]?.kind, 'Stocking')
  assert.equal(stocked.rows[0]?.lat, 40.7)
  assert.equal(stocked.rows.some((row) => row.linkOnly), false)
})

test('a chosen state and type leave the other lists out', () => {
  const listing = assembleFreshwaterRows('nj', 'rivers', {
    gauges: [
      gauge({ site: '01445500', name: 'PEQUEST RIVER AT PEQUEST NJ', state: 'New Jersey', region: 'New Jersey', lat: 40.8, lon: -74.9 }),
      gauge({ site: '01400000', name: 'BEAVER KILL AT COOKS FALLS NY', state: 'New York', lat: 42.0, lon: -74.5 }),
    ],
    lakes: [lake],
    nyStocking: [nyStock],
    meStocking: [meStock],
    nyDec: [],
    njWaters: [],
    meDashboard: [],
    nhWaters: [],
    ctDeep: [],
    ma: [],
    paPfbc: [],
    riDem: [],
    parking: [],
    vt: [],
    stockingYear: null,
  })
  assert.deepEqual(listing.rows.map((row) => row.site), ['01445500'])
  assert.deepEqual(listing.sourceLinks, [])
})

test('map points come from the water itself or one same-state name match', () => {
  const sources = {
    gauges: [
      gauge({ site: '01445500', name: 'PEQUEST RIVER AT PEQUEST NJ', state: 'New Jersey', region: 'New Jersey', county: 'Warren', lat: 40.8, lon: -74.9 }),
      gauge({ site: '01362200', name: 'ESOPUS CREEK AT ALLABEN NY', state: 'New York', county: 'Ulster County', lat: 42.1, lon: -74.3 }),
      gauge({ site: '1', name: 'MIRROR LAKE NY', state: 'New York', county: 'Essex', lat: 44.2, lon: -73.9 }),
    ],
    lakes: [
      { ...lake, lat: 41.95, lon: -74.2 },
      { ...lake, id: 'long-warren', name: 'LONG POND', county: 'Warren', lat: 43.68, lon: -73.65 },
      { ...lake, id: 'long-chenango', name: 'LONG POND', county: 'Chenango', lat: 42.42, lon: -75.85 },
      { ...lake, id: 'mirror', name: 'MIRROR LAKE', county: 'Essex', lat: null, lon: null },
      { ...lake, id: 'hidden', name: 'HIDDEN POND', county: 'Essex', lat: null, lon: null },
    ],
    nyStocking: [
      nyStock,
      { ...nyStock, id: 'ash', waterbody: 'ASHOKAN RESERVOIR', county: 'Ulster' },
      { ...nyStock, id: 'long-w', waterbody: 'Long Pond', county: 'Warren' },
      { ...nyStock, id: 'long-open', waterbody: 'Long Pond', county: null },
      { ...nyStock, id: 'mystery', waterbody: 'No Such Pond', county: 'Essex' },
    ],
    meStocking: [{ ...meStock, water: 'ASHOKAN RESERVOIR', county: 'Ulster' }],
    nyDec: [],
    njWaters: [],
    meDashboard: [],
    nhWaters: [],
    ctDeep: [],
    ma: [],
    paPfbc: [],
    riDem: [],
    parking: [],
    vt: [],
    stockingYear: '2025',
  }
  const listing = assembleFreshwaterRows('all', 'all', sources)
  assert.equal(listing.rows.find((row) => row.site === '01445500')?.lat, 40.8)
  assert.equal(listing.rows.find((row) => row.kind === 'Lake' && row.name === 'Ashokan Reservoir')?.lon, -74.2)
  const stockedAshokan = listing.rows.find((row) => row.kind === 'Stocking' && row.stateCode === 'ny' && row.name === 'Ashokan Reservoir')
  assert.equal(stockedAshokan?.lat, 41.95)
  assert.equal(stockedAshokan?.lon, -74.2)
  assert.equal(listing.rows.find((row) => row.kind === 'Stocking' && row.name === 'Esopus Creek')?.lat, null)
  assert.equal(listing.rows.find((row) => row.id === 'ny-stock-long-w')?.lat, 43.68)
  assert.equal(listing.rows.find((row) => row.id === 'ny-stock-long-open')?.lat, null)
  assert.equal(listing.rows.find((row) => row.name === 'No Such Pond')?.lat, null)
  assert.equal(listing.rows.find((row) => row.stateCode === 'me' && row.name === 'Ashokan Reservoir')?.lat, null)
  assert.equal(listing.rows.find((row) => row.name === 'Mirror Lake')?.lat, 44.2)
  assert.equal(listing.rows.find((row) => row.name === 'Hidden Pond')?.lat, null)

  const rivers = assembleFreshwaterRows('nj', 'rivers', sources)
  assert.deepEqual(rivers.rows.map((row) => row.kind), ['River'])
  assert.equal(rivers.rows[0]?.lat, 40.8)
  const lakesOnly = assembleFreshwaterRows('ny', 'lakes', sources)
  assert.equal(lakesOnly.rows.every((row) => row.kind === 'Lake'), true)
  assert.equal(lakesOnly.rows.some((row) => row.lat != null), true)
  const stocked = assembleFreshwaterRows('ny', 'stocking', sources)
  assert.equal(stocked.rows.every((row) => row.kind === 'Stocking'), true)
  assert.equal(stocked.rows.find((row) => row.name === 'Ashokan Reservoir')?.lat, 41.95)
})

test('Maine GIS layers appear on the ME all view with coordinates', () => {
  const meDashboard: import('@/lib/fishing/me-waters-dashboard').MeDashboardRow[] = [
    {
      id: 'mef-boat_launch-1',
      kind: 'boat_launch',
      name: 'Moosehead Lake boat launch',
      water: 'Moosehead Lake',
      county: 'Piscataquis',
      town: 'Greenville',
      lat: 45.5,
      lon: -69.6,
      description: null,
      status: 'Freshwater',
      species: null,
      stockingInfo: null,
      regsText: null,
      accessType: 'Gravel',
      href: 'https://www.maine.gov/ifw/fishing-boating/fishing/',
      sourceName: 'Maine GeoLibrary boat launches',
      sourceHref: 'https://example.com',
      sourceNote: 'Maine GeoLibrary',
    },
  ]
  const listing = assembleFreshwaterRows('me', 'all', {
    gauges: [
      gauge({ site: '01054200', name: 'PENOBSCOT RIVER AT WEST ENFIELD ME', state: 'Maine', region: 'Maine', lat: 45.1, lon: -68.5 }),
    ],
    lakes: [],
    nyStocking: [],
    meStocking: [],
    nyDec: [],
    njWaters: [],
    meDashboard,
    nhWaters: [],
    ctDeep: [],
    ma: [],
    paPfbc: [],
    riDem: [],
    parking: [],
    vt: [],
    stockingYear: null,
  })
  assert.ok(listing.rows.some((row) => row.id.startsWith('mef-boat_launch') && row.lat === 45.5))
  assert.ok(listing.rows.some((row) => row.kind === 'River'))
})

test('Rhode Island GIS rows replace link-only stocking placeholders', () => {
  const riRow: RiDashboardRow = {
    id: 'rif-stocked_water-1',
    kind: 'stocking',
    name: 'Meadowbrook Pond',
    water: 'Meadowbrook Pond',
    town: null,
    lat: 41.5,
    lon: -71.6,
    description: 'RI DEM trout stocking location',
    accessType: null,
    stockingInfo: 'Stocking class: 2',
    species: '2',
    acres: null,
    launch: null,
    status: '2',
    sourceHref: 'https://dem.ri.gov/natural-resources-bureau/fish-wildlife',
    sourceName: 'RI DEM trout stocking points (same map)',
  }
  const listing = assembleFreshwaterRows('ri', 'stocking', {
    gauges: [],
    lakes: [],
    nyStocking: [],
    meStocking: [],
    nyDec: [],
    njWaters: [],
    meDashboard: [],
    nhWaters: [],
    ctDeep: [],
    ma: [],
    paPfbc: [],
    riDem: [riRow],
    parking: [],
    vt: [],
    stockingYear: null,
  })
  assert.equal(listing.rows.length, 1)
  assert.equal(listing.rows[0]?.linkOnly, false)
  assert.equal(listing.rows[0]?.lat, 41.5)
  assert.equal(listing.rows[0]?.sourceName, 'RI DEM trout stocking points (same map)')
  assert.equal(freshwaterLayout('ri', 'rivers'), 'summary')
})

test('NJ GIS rows replace link-only lake and stocking placeholders', () => {
  const njWaters = [
    {
      id: 'njf-stocked_lake-1',
      kind: 'lake' as const,
      name: 'Clinton Reservoir',
      water: 'Clinton Reservoir',
      county: null,
      town: null,
      lat: 40.7,
      lon: -74.9,
      description: null,
      accessType: null,
      photoHref: null,
      sourceHref: 'https://example.com',
      sourceName: 'NJDEP trout stocked waters (Feb 2022)',
      stockingInfo: null,
      regsText: null,
      status: null,
      acres: null,
      when: null,
      number: null,
      href: null,
    },
    {
      id: 'njf-schedule-lake-9',
      kind: 'stocking' as const,
      name: 'Lake Aeroflex',
      water: 'Lake Aeroflex',
      county: null,
      town: null,
      lat: 41.0,
      lon: -74.8,
      description: null,
      accessType: null,
      photoHref: null,
      sourceHref: 'https://example.com/schedule',
      sourceName: 'NJDEP trout stocking schedule',
      stockingInfo: 'SPRING · 4/1/2025',
      regsText: null,
      status: 'SPRING · 4/1/2025',
      acres: null,
      when: 'SPRING · 4/1/2025',
      number: '500',
      href: null,
    },
  ]
  const listing = assembleFreshwaterRows('nj', 'all', {
    gauges: [],
    lakes: [],
    nyStocking: [],
    meStocking: [],
    nyDec: [],
    njWaters,
    meDashboard: [],
    nhWaters: [],
    ctDeep: [],
    ma: [],
    paPfbc: [],
    riDem: [],
    parking: [],
    vt: [],
    stockingYear: null,
  })
  assert.equal(listing.rows.some((row) => row.linkOnly && row.stateCode === 'nj'), false)
  assert.ok(listing.rows.some((row) => row.name === 'Clinton Reservoir' && row.kind === 'Lake'))
  assert.ok(listing.rows.some((row) => row.name === 'Lake Aeroflex' && row.kind === 'Stocking' && row.number === '500'))
})
