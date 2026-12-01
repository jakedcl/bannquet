import {
  FRESHWATER_STATES,
  freshwaterStateCode,
  freshwaterStateLabel,
  LAKE_LINKS,
  STOCKING_LINKS,
  type FreshwaterState,
  type FreshwaterStateFilter,
  type FreshwaterTab,
  type OutboundLink,
} from '@/lib/fishing/freshwater-states'
import {
  buildLakeRows,
  buildMeDashboardWaterRows,
  buildMeStockingRows,
  buildNjWaterRows,
  buildNhWaterRows,
  buildMaWaterRows,
  buildNyDecWaterRows,
  buildCtWaterRows,
  buildNyRiverRows,
  buildNyStockingRows,
  buildPaWaterRows,
  buildParkingWaterRows,
  buildRiWaterRows,
  buildVtWaterRows,
  FISHING_WATER_TYPE_LABEL,
  type FishingWaterRow,
  type FishingWaterType,
} from '@/lib/fishing/fishing-waters'
import type { FishingLake } from '@/lib/fishing/lakes'
import type { MaineStockingRow } from '@/lib/fishing/maine-stocking'
import type { MeDashboardRow } from '@/lib/fishing/me-waters-dashboard'
import type { CtDashboardRow } from '@/lib/fishing/ct-waters-deep'
import type { MaDashboardRow } from '@/lib/fishing/ma-waters'
import type { NhDashboardRow } from '@/lib/fishing/nh-waters'
import type { NjDashboardRow } from '@/lib/fishing/nj-waters'
import type { NyDecDashboardRow } from '@/lib/fishing/ny-waters-dec'
import type { RiDashboardRow } from '@/lib/fishing/ri-waters-dem'
import type { PaPfbcDashboardRow } from '@/lib/fishing/pa-waters-pfbc'
import type { VtDashboardRow } from '@/lib/fishing/vt-waters'
import { parseGaugeNumber, plainWaterName, type FieldState, type GaugeView } from '@/lib/fishing/readings'
import type { ParkingArea } from '@/lib/fishing/pfr'
import type { ActualStocking } from '@/lib/fishing/stocking'
import { indexWaterPlaces, locateWater, type WaterPlace } from '@/lib/fishing/water-places'

/** Map pins only use River, Lake, and Stocking. */
export type MapFreshwaterKind = 'River' | 'Lake' | 'Stocking'

/** @deprecated Map code — use MapFreshwaterKind. */
export type FreshwaterKind = MapFreshwaterKind

export type FreshwaterTableKind =
  | MapFreshwaterKind
  | 'Trout stream'
  | 'Special regulations'
  | 'Boat launch'
  | 'Fishing pier'
  | 'Angler parking'
  | 'Fishing access'
  | 'Stocked water'
  | 'Planned stocking'
  | 'Wild trout'
  | 'Hatchery'
  | 'Special regulations (lake)'
  | 'Restricted stream'
  | 'Restricted lake'
  | 'Streambank fishing'
  | 'Family-friendly fishing'
  | 'Fish & wildlife facility'
  | 'Coastal access'
  | 'Fish advisory'
  | 'Link'

export type FreshwaterLayout = 'summary' | FreshwaterTableKind

export type FreshwaterRow = {
  id: string
  name: string
  stateLabel: string
  stateCode: FreshwaterState | null
  kind: FreshwaterTableKind
  /** Verdict, species, last stocked date, or "Link only". */
  status: string | null
  href: string | null
  external: boolean
  usgsHref: string | null
  search: string
  site: string | null
  flow: string | null
  flowSort: number | null
  flowState: FieldState | null
  temp: string | null
  tempState: FieldState | null
  verdict: string | null
  county: string | null
  town: string | null
  species: string | null
  acres: string | null
  note: string | null
  launch: string | null
  when: string | null
  number: string | null
  numberSort: number | null
  lat: number | null
  lon: number | null
  stockingInfo: string | null
  regsText: string | null
  description: string | null
  accessType: string | null
  photoHref: string | null
  sourceName: string | null
  sourceHref: string | null
  linkOnly: boolean
}

const EMPTY_FIELDS = {
  status: null,
  href: null,
  external: false,
  usgsHref: null,
  site: null,
  flow: null,
  flowSort: null,
  flowState: null,
  temp: null,
  tempState: null,
  verdict: null,
  county: null,
  town: null,
  species: null,
  acres: null,
  note: null,
  launch: null,
  when: null,
  number: null,
  numberSort: null,
  lat: null,
  lon: null,
  stockingInfo: null,
  regsText: null,
  description: null,
  accessType: null,
  photoHref: null,
  sourceName: null,
  sourceHref: null,
  linkOnly: false,
} satisfies Omit<FreshwaterRow, 'id' | 'name' | 'stateLabel' | 'stateCode' | 'kind' | 'search'>

function waterTypeToKind(type: FishingWaterType): FreshwaterTableKind {
  if (type === 'link') return 'Link'
  return FISHING_WATER_TYPE_LABEL[type] as FreshwaterTableKind
}

function countNumber(value: string | null): number | null {
  if (!value) return null
  const parsed = Number(value.replace(/,/g, ''))
  return Number.isFinite(parsed) ? parsed : null
}

function leadingNumber(value: string | null): number | null {
  if (!value) return null
  return parseGaugeNumber(value.split(' ')[0] ?? '')
}

function fromWater(row: FishingWaterRow, gauge?: GaugeView): FreshwaterRow {
  const flow = gauge?.flowState === 'value' ? gauge.flow : null
  const temp = gauge?.tempState === 'value' ? gauge.temp : null
  const verdict = gauge?.verdict?.trim() ? gauge.verdict : null
  return {
    ...EMPTY_FIELDS,
    id: row.id,
    name: row.name,
    stateLabel: row.stateLabel,
    stateCode: row.state,
    kind: waterTypeToKind(row.type),
    status: row.status,
    href: row.href,
    external: row.external,
    usgsHref: row.usgsHref,
    search: row.search,
    site: row.site,
    flow,
    flowSort: leadingNumber(flow),
    flowState: gauge?.flowState ?? null,
    temp,
    tempState: gauge?.tempState ?? null,
    verdict,
    county: row.county,
    town: row.town,
    species: row.species,
    acres: row.acres,
    note: row.note,
    launch: row.launch,
    when: row.when,
    number: row.number,
    numberSort: countNumber(row.number),
    lat: row.lat,
    lon: row.lon,
    stockingInfo: row.stockingInfo,
    regsText: row.regsText,
    description: row.description,
    accessType: row.accessType,
    photoHref: row.photoHref,
    sourceName: row.sourceName,
    sourceHref: row.sourceHref,
    linkOnly: row.linkOnly,
  }
}

/** All states or all types share one short table. One state and one type keep that type's columns. */
export function freshwaterLayout(state: FreshwaterStateFilter, tab: FreshwaterTab): FreshwaterLayout {
  if (state === 'all' || tab === 'all') return 'summary'
  if (tab === 'lakes' && (state === 'ma' || state === 'vt')) return 'summary'
  if (tab === 'lakes') return 'Lake'
  if (tab === 'stocking') return 'Stocking'
  if (tab === 'rivers' && (state === 'ny' || state === 'ma' || state === 'pa' || state === 'vt' || state === 'ct' || state === 'me' || state === 'ri' || state === 'nj')) return 'summary'
  return 'River'
}

export type FreshwaterSources = {
  gauges: GaugeView[]
  lakes: FishingLake[]
  nyStocking: ActualStocking[]
  meStocking: MaineStockingRow[]
  nyDec: NyDecDashboardRow[]
  njWaters: NjDashboardRow[]
  meDashboard: MeDashboardRow[]
  nhWaters: NhDashboardRow[]
  ctDeep: CtDashboardRow[]
  paPfbc: PaPfbcDashboardRow[]
  riDem: RiDashboardRow[]
  parking: ParkingArea[]
  ma: MaDashboardRow[]
  vt: VtDashboardRow[]
  stockingYear: string | null
}

export type FreshwaterListing = {
  rows: FreshwaterRow[]
  sourceLinks: OutboundLink[]
  emptyLinks: OutboundLink[]
}

function statesIn(state: FreshwaterStateFilter): FreshwaterState[] {
  if (state === 'all') return FRESHWATER_STATES.map((item) => item.code)
  return [state]
}

function haystack(...parts: (string | null | undefined)[]): string {
  return parts.filter((part) => part && part.trim()).join(' ').toLowerCase()
}

function tabIncludesType(tab: FreshwaterTab, type: FishingWaterType): boolean {
  if (tab === 'all') {
    return type !== 'link'
  }
  if (tab === 'rivers') {
    return (
      type === 'river'
      || type === 'trout_stream'
      || type === 'special_regulation'
      || type === 'wild_trout'
      || type === 'restricted_stream'
      || type === 'streambank_fishing'
    )
  }
  if (tab === 'lakes') {
    return (
      type === 'lake'
      || type === 'fishing_access'
      || type === 'boat_launch'
      || type === 'fishing_pier'
      || type === 'special_regulation_lake'
      || type === 'restricted_lake'
      || type === 'family_fishing'
      || type === 'wild_trout'
    )
  }
  if (tab === 'stocking') {
    return type === 'stocking' || type === 'stocked_water' || type === 'stocking_planned'
  }
  return false
}

export function assembleFreshwaterRows(
  state: FreshwaterStateFilter,
  tab: FreshwaterTab,
  sources: FreshwaterSources,
): FreshwaterListing {
  const rows: FreshwaterRow[] = []
  const sourceLinks: OutboundLink[] = []
  const places = indexWaterPlaces(catalogPlaces(sources))
  const locate = (name: string, county: string | null, code: FreshwaterState | null) =>
    locateWater(name, county, code, places)

  const gaugeBySite = new Map(sources.gauges.map((gauge) => [gauge.site, gauge]))
  const waters: FishingWaterRow[] = []

  for (const gauge of sources.gauges) {
    const code = freshwaterStateCode(gauge.state)
    if (state !== 'all' && code !== state) continue
    if (code === 'ny') {
      waters.push(...buildNyRiverRows([gauge], 'NY'))
    } else if (code) {
      const point = gauge.lat != null && gauge.lon != null ? { lat: gauge.lat, lon: gauge.lon } : null
      if (!point) continue
      waters.push({
        id: `river-${gauge.site}`,
        name: plainWaterName(gauge.name),
        state: code,
        stateLabel: freshwaterStateLabel(code),
        county: gauge.county,
        town: null,
        type: 'river',
        lat: point.lat,
        lon: point.lon,
        status: gauge.verdict?.trim() ? gauge.verdict : null,
        species: null,
        stockingInfo: null,
        regsText: null,
        sourceName: 'USGS',
        sourceHref: gauge.usgsHref ?? 'https://waterdata.usgs.gov',
        updatedAt: gauge.updatedAt,
        acres: null,
        note: null,
        description: null,
        accessType: null,
        photoHref: null,
        linkOnly: false,
        href: `/fishing/${gauge.site}`,
        external: false,
        usgsHref: gauge.usgsHref,
        site: gauge.site,
        launch: null,
        when: null,
        number: null,
        search: haystack(gauge.name, gauge.county, gauge.state, gauge.site, 'river'),
      })
    }
  }

  const nyLakes = sources.lakes.length > 0 && (state === 'all' || state === 'ny')
  if (nyLakes && (tab === 'all' || tab === 'lakes')) {
    waters.push(...buildLakeRows(sources.lakes, 'ny', 'NY'))
  }

  const nyStocked = sources.nyStocking.length > 0 && (state === 'all' || state === 'ny')
  if (nyStocked && (tab === 'all' || tab === 'stocking')) {
    waters.push(
      ...buildNyStockingRows(sources.nyStocking, sources.stockingYear, (name, county) =>
        locate(name, county, 'ny'),
      ),
    )
    sourceLinks.push(...(STOCKING_LINKS.ny ?? []))
  }

  const meDashboardLoaded =
    sources.meDashboard.length > 0 && (state === 'all' || state === 'me')
  if (meDashboardLoaded && (tab === 'all' || tab === 'lakes')) {
    waters.push(...buildMeDashboardWaterRows(sources.meDashboard))
  }

  const meStocked = sources.meStocking.length > 0 && (state === 'all' || state === 'me')
  if (meStocked && (tab === 'all' || tab === 'stocking')) {
    waters.push(
      ...buildMeStockingRows(sources.meStocking, (name, county) => locate(name, county, 'me')).filter(
        (row) => row.lat != null && row.lon != null,
      ),
    )
    sourceLinks.push(...(STOCKING_LINKS.me ?? []))
  }

  const ctDeepLoaded = sources.ctDeep.length > 0 && (state === 'all' || state === 'ct')
  if (ctDeepLoaded && (tab === 'all' || state === 'ct')) {
    waters.push(...buildCtWaterRows(sources.ctDeep))
  }

  const maRows = sources.ma.length > 0 && (state === 'all' || state === 'ma')
  if (maRows) {
    waters.push(...buildMaWaterRows(sources.ma))
  }

  if (state === 'all' || state === 'pa') {
    const paBuilt = buildPaWaterRows(sources.paPfbc)
    for (const row of paBuilt) {
      if (!tabIncludesType(tab, row.type)) continue
      waters.push(row)
    }
  }

  const vtRows = sources.vt.length > 0 && (state === 'all' || state === 'vt')
  if (vtRows) {
    waters.push(...buildVtWaterRows(sources.vt))
  }

  if (state === 'all' || state === 'ny') {
    const decRows = buildNyDecWaterRows(sources.nyDec)
    for (const row of decRows) {
      if (tab === 'all') {
        waters.push(row)
      } else if (tab === 'rivers' && (row.type === 'trout_stream' || row.type === 'special_regulation')) {
        waters.push(row)
      }
    }
    if (tab === 'all') {
      waters.push(...buildParkingWaterRows(sources.parking))
    }
  }

  const njLoaded = sources.njWaters.length > 0
  if (njLoaded && (state === 'all' || state === 'nj')) {
    for (const row of buildNjWaterRows(sources.njWaters)) {
      if (!tabIncludesType(tab, row.type)) continue
      waters.push(row)
    }
    if (tab === 'stocking') {
      sourceLinks.push(...(STOCKING_LINKS.nj ?? []))
    }
  }

  const nhLoaded = sources.nhWaters.length > 0 && (state === 'all' || state === 'nh')
  const nhLakes = nhLoaded && (tab === 'all' || tab === 'lakes')
  const nhStock = nhLoaded && (tab === 'all' || tab === 'stocking')
  if (nhLoaded) {
    const nhRows = buildNhWaterRows(sources.nhWaters)
    for (const row of nhRows) {
      if (tab === 'all') {
        waters.push(row)
      } else if (nhLakes && row.type === 'lake') {
        waters.push(row)
      } else if (nhStock && row.type === 'stocking') {
        waters.push(row)
      }
    }
    if (nhStock) {
      sourceLinks.push(...(STOCKING_LINKS.nh ?? []))
    }
  }

  const riLoaded = sources.riDem.length > 0 && (state === 'all' || state === 'ri')
  if (riLoaded) {
    const riRows = buildRiWaterRows(sources.riDem)
    for (const row of riRows) {
      if (!tabIncludesType(tab, row.type)) continue
      waters.push(row)
    }
    if (tab === 'all' || tab === 'stocking') {
      sourceLinks.push(...(STOCKING_LINKS.ri ?? []))
    }
  }

  const seenIds = new Set<string>()
  for (const water of waters) {
    if (!tabIncludesType(tab, water.type)) continue
    if (seenIds.has(water.id)) continue
    seenIds.add(water.id)
    const gauge = water.site ? gaugeBySite.get(water.site) : undefined
    rows.push(fromWater(water, gauge))
  }

  const nyLakesLoaded = nyLakes && sources.lakes.length > 0
  const nyStockLoaded = nyStocked
  const meStockLoaded = meStocked
  const njStockLoaded = njLoaded && sources.njWaters.some((row) => row.kind === 'stocking')
  const njLakesLoaded = njLoaded && sources.njWaters.some((row) => row.kind === 'lake')
  const meLakesLoaded =
    meDashboardLoaded && sources.meDashboard.some((row) => row.kind === 'wild_trout' || row.kind === 'boat_launch')
  const nhLakesLoaded = nhLoaded && sources.nhWaters.some((row) => row.kind === 'lake')
  const nhStockLoaded = nhLoaded && sources.nhWaters.some((row) => row.kind === 'stocking')
  const maGisLoaded = sources.ma.length > 0
  const vtGisLoaded = sources.vt.length > 0
  const paLakesLoaded =
    sources.paPfbc.length > 0
    && (state === 'all' || state === 'pa')
    && sources.paPfbc.some((row) => row.gisKind === 'special_regulation_lake' || row.gisKind === 'best_fishing_lake')
  const paStockLoaded =
    sources.paPfbc.length > 0
    && (state === 'all' || state === 'pa')
    && sources.paPfbc.some((row) => row.gisKind === 'stocked_stream')
  const ctStockLoaded =
    ctDeepLoaded && sources.ctDeep.some((row) => row.kind === 'stocking_stream' || row.kind === 'stocked_lake')
  const ctLakesLoaded =
    ctDeepLoaded
    && sources.ctDeep.some((row) => row.kind === 'stocked_lake' || row.kind === 'fma_lake' || row.kind === 'enhanced_fishing')
  const riLakesLoaded = riLoaded && sources.riDem.some((row) => row.kind === 'lake')
  const riStockLoaded = riLoaded && sources.riDem.some((row) => row.kind === 'stocking')

  for (const code of statesIn(state)) {
    if (
      (tab === 'all' || tab === 'lakes')
      && !(code === 'ny' && nyLakesLoaded)
      && !(code === 'nj' && njLakesLoaded)
      && !(code === 'nh' && nhLakesLoaded)
      && !(code === 'ma' && maGisLoaded)
      && !(code === 'vt' && vtGisLoaded)
      && !(code === 'pa' && paLakesLoaded)
      && !(code === 'ct' && ctLakesLoaded)
      && !(code === 'me' && meLakesLoaded)
      && !(code === 'ri' && riLakesLoaded)
    ) {
      for (const [index, link] of (LAKE_LINKS[code] ?? []).entries()) {
        rows.push(linkRow(code, 'Lake', link, index))
      }
    }
    if (
      (tab === 'all' || tab === 'stocking')
      && !((code === 'ny' && nyStockLoaded) || (code === 'me' && meStockLoaded) || (code === 'nj' && njStockLoaded) || (code === 'nh' && nhStockLoaded) || (code === 'pa' && paStockLoaded) || (code === 'ct' && ctStockLoaded) || (code === 'ri' && riStockLoaded))
      && !(code === 'ma' && maGisLoaded)
      && !(code === 'vt' && vtGisLoaded && tab === 'all')
    ) {
      for (const [index, link] of (STOCKING_LINKS[code] ?? []).entries()) {
        rows.push(linkRow(code, 'Stocking', link, index))
      }
    }
  }

  return { rows, sourceLinks, emptyLinks: rows.length === 0 ? stateLinks(state) : [] }
}

function catalogPlaces(sources: FreshwaterSources): WaterPlace[] {
  const places: WaterPlace[] = []
  for (const gauge of sources.gauges) {
    if (gauge.lat == null || gauge.lon == null) continue
    places.push({
      name: gauge.name,
      county: gauge.county,
      state: freshwaterStateCode(gauge.state),
      lat: gauge.lat,
      lon: gauge.lon,
    })
  }
  for (const lake of sources.lakes) {
    if (lake.lat == null || lake.lon == null) continue
    places.push({
      name: lake.name,
      county: lake.county,
      state: 'ny',
      lat: lake.lat,
      lon: lake.lon,
    })
  }
  for (const area of sources.parking) {
    if (area.lat == null || area.lon == null) continue
    places.push({
      name: area.water,
      county: area.county,
      state: 'ny',
      lat: area.lat,
      lon: area.lon,
    })
  }
  for (const row of sources.ma) {
    places.push({
      name: row.name,
      county: null,
      state: 'ma',
      lat: row.lat,
      lon: row.lon,
    })
  }
  for (const row of sources.vt) {
    places.push({
      name: row.water ?? row.name,
      county: row.county,
      state: 'vt',
      lat: row.lat,
      lon: row.lon,
    })
  }
  for (const row of sources.meDashboard) {
    const name = row.water ?? row.name
    places.push({
      name,
      county: row.county,
      state: 'me',
      lat: row.lat,
      lon: row.lon,
    })
  }
  return places
}

function linkRow(code: FreshwaterState, kind: MapFreshwaterKind, link: OutboundLink, index: number): FreshwaterRow {
  return {
    ...EMPTY_FIELDS,
    id: `link-${kind.toLowerCase()}-${code}-${index}`,
    name: link.label,
    stateLabel: freshwaterStateLabel(code),
    stateCode: code,
    kind,
    status: 'Link only',
    href: link.href,
    external: true,
    linkOnly: true,
    sourceName: link.label,
    sourceHref: link.href,
    note: link.note,
    description: link.note,
    search: haystack(link.label, link.note, kind, freshwaterStateLabel(code), 'link'),
  }
}

function stateLinks(state: FreshwaterStateFilter): OutboundLink[] {
  if (state === 'all') return []
  const seen = new Set<string>()
  const links = [...(LAKE_LINKS[state] ?? []), ...(STOCKING_LINKS[state] ?? [])]
  return links.filter((link) => {
    if (seen.has(link.href)) return false
    seen.add(link.href)
    return true
  })
}

export type { FishingWaterRow, FishingWaterType }