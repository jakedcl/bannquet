import type { FreshwaterState } from '@/lib/fishing/freshwater-states'
import type { FishingLake } from '@/lib/fishing/lakes'
import type { MaineStockingRow } from '@/lib/fishing/maine-stocking'
import type { MeDashboardRow } from '@/lib/fishing/me-waters-dashboard'
import type { CtDashboardRow } from '@/lib/fishing/ct-waters-deep'
import { CT_DEEP_FISHING_URL } from '@/lib/fishing/fishing-source-meta'
import type { MaDashboardRow } from '@/lib/fishing/ma-waters'
import type { NhDashboardRow } from '@/lib/fishing/nh-waters'
import type { NjDashboardRow } from '@/lib/fishing/nj-waters'
import type { NyDecDashboardRow } from '@/lib/fishing/ny-waters-dec'
import type { RiDashboardRow } from '@/lib/fishing/ri-waters-dem'
import type { PaPfbcDashboardRow } from '@/lib/fishing/pa-waters-pfbc'
import type { FishingGisKind, FishingGisProperties, FishingState } from '@/lib/fishing/fishing-gis-types'
import { COOPS_TIDES_INFO_URL, FISHING_STATE_ATTRIBUTION, type FishingGisSourceId } from '@/lib/fishing/fishing-gis-types'
import {
  ME_IFW_FISHING_URL,
  NJ_FW_FISHING_URL,
  RI_DEM_FISHING_URL,
} from '@/lib/fishing/fishing-source-meta'
import { MA_LICENSE_URL } from '@/lib/backcountry/sources'
import type { ParkingArea } from '@/lib/fishing/pfr'
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry'
import type { VtDashboardRow } from '@/lib/fishing/vt-waters'
import { plainWaterName, type GaugeView } from '@/lib/fishing/readings'
import type { ActualStocking } from '@/lib/fishing/stocking'
import type { ShoreSpot } from '@/lib/fishing/shore-spots'

/** Dashboard row for a named water or access site. Every row has a location. */
export type FishingWaterType =
  | 'river'
  | 'lake'
  | 'stocking'
  | 'trout_stream'
  | 'special_regulation'
  | 'boat_launch'
  | 'fishing_access'
  | 'fishing_pier'
  | 'angler_parking'
  | 'wild_trout'
  | 'stocked_water'
  | 'stocking_planned'
  | 'hatchery'
  | 'special_regulation_lake'
  | 'restricted_stream'
  | 'restricted_lake'
  | 'streambank_fishing'
  | 'family_fishing'
  | 'fishing_facility'
  | 'coastal_access'
  | 'fish_consumption_advisory'
  | 'tide_station'
  | 'consumption_advisory'
  | 'ocean_area'
  | 'artificial_reef'
  | 'link'

export type FishingWaterRow = {
  id: string
  name: string
  state: FreshwaterState | null
  stateLabel: string
  county: string | null
  town: string | null
  type: FishingWaterType
  lat: number | null
  lon: number | null
  status: string | null
  species: string | null
  stockingInfo: string | null
  regsText: string | null
  sourceName: string
  sourceHref: string
  updatedAt: string | null
  acres: string | null
  note: string | null
  description: string | null
  accessType: string | null
  photoHref: string | null
  linkOnly: boolean
  href: string | null
  external: boolean
  usgsHref: string | null
  site: string | null
  launch: string | null
  when: string | null
  number: string | null
  search: string
}

export const FISHING_WATER_TYPE_LABEL: Record<FishingWaterType, string> = {
  river: 'River',
  lake: 'Lake',
  stocking: 'Stocking',
  trout_stream: 'Trout stream',
  special_regulation: 'Special regulations',
  boat_launch: 'Boat launch',
  fishing_access: 'Fishing access',
  fishing_pier: 'Fishing pier',
  angler_parking: 'Angler parking',
  wild_trout: 'Wild trout',
  stocked_water: 'Stocked water',
  stocking_planned: 'Planned stocking',
  hatchery: 'Hatchery',
  special_regulation_lake: 'Special regulations (lake)',
  restricted_stream: 'Restricted stream',
  restricted_lake: 'Restricted lake',
  streambank_fishing: 'Streambank fishing',
  family_fishing: 'Family-friendly fishing',
  fishing_facility: 'Fish & wildlife facility',
  coastal_access: 'Coastal access',
  fish_consumption_advisory: 'Fish advisory',
  tide_station: 'Tide station',
  consumption_advisory: 'Consumption advisory',
  ocean_area: 'Ocean fishing area',
  artificial_reef: 'Artificial reef',
  link: 'Link',
}

const GIS_SOURCE_PAGE: Partial<Record<FishingGisSourceId, string>> = {
  coops: COOPS_TIDES_INFO_URL,
  nj: NJ_FW_FISHING_URL,
  ct: CT_DEEP_FISHING_URL,
  ri: RI_DEM_FISHING_URL,
  me: ME_IFW_FISHING_URL,
  ma: MA_LICENSE_URL,
}

function fishingStateLabel(code: FishingState | string | undefined): string {
  return typeof code === 'string' && code.length === 2 ? code.toUpperCase() : '—'
}

export function gisKindToWaterType(kind: FishingGisKind): FishingWaterType {
  switch (kind) {
    case 'coastal_access':
      return 'coastal_access'
    case 'tide_station':
      return 'tide_station'
    case 'fish_consumption_advisory':
      return 'consumption_advisory'
    case 'ocean_fishing_area':
      return 'ocean_area'
    case 'artificial_reef':
      return 'artificial_reef'
    case 'boat_launch':
      return 'boat_launch'
    case 'fishing_pier':
      return 'fishing_pier'
    case 'fishing_access':
      return 'fishing_access'
    default:
      return 'link'
  }
}

const CT_DEEP_SOURCE = {
  name: 'CT DEEP GIS',
  href: CT_DEEP_FISHING_URL,
}

function vtGisKindToType(kind: FishingGisKind): FishingWaterType {
  switch (kind) {
    case 'fishing_access':
      return 'fishing_access'
    case 'special_regulation':
      return 'special_regulation'
    case 'special_regulation_lake':
      return 'special_regulation_lake'
    case 'restricted_stream':
      return 'restricted_stream'
    case 'restricted_lake':
      return 'restricted_lake'
    case 'wild_trout':
      return 'wild_trout'
    case 'streambank_fishing':
      return 'streambank_fishing'
    case 'family_fishing':
      return 'family_fishing'
    case 'fishing_facility':
      return 'fishing_facility'
    default:
      return 'fishing_access'
  }
}

function maGisKindToType(kind: FishingGisKind): FishingWaterType {
  switch (kind) {
    case 'trout_stream':
      return 'trout_stream'
    case 'boat_launch':
      return 'boat_launch'
    case 'fishing_pier':
      return 'fishing_pier'
    case 'stocked_water':
      return 'stocked_water'
    case 'stocking_planned':
      return 'stocking_planned'
    default:
      return 'fishing_access'
  }
}

export type FishingWaterSources = {
  gauges: GaugeView[]
  lakes: FishingLake[]
  nyStocking: ActualStocking[]
  meStocking: MaineStockingRow[]
  nyDec: NyDecDashboardRow[]
  parking: ParkingArea[]
  stockingYear: string | null
}

function haystack(...parts: (string | null | undefined)[]): string {
  return parts.filter((part) => part && part.trim()).join(' ').toLowerCase()
}

const NY_STOCKING_SOURCE = {
  name: 'NY DEC actual stocking',
  href: 'https://data.ny.gov/Recreation/Fish-Stocking-Lists-Actual-Beginning-2011/e52k-ymww',
}

const NY_LAKES_SOURCE = {
  name: 'NY Open Data lakes',
  href: 'https://data.ny.gov/Recreation/Fishing-Lakes-and-Ponds/mw8j-wduf',
}

const NY_DEC_SOURCE = {
  name: 'NYSDEC',
  href: 'https://www.dec.ny.gov/outdoor/fishing.html',
}

const NY_PFR_SOURCE = {
  name: 'NY public fishing rights parking',
  href: 'https://data.ny.gov/Recreation/Public-Fishing-Rights-Parking-Areas/9vef-6whi',
}

const ME_STOCKING_SOURCE = {
  name: 'Maine IFW stocking PDF',
  href: 'https://www.maine.gov/ifw/docs/current_stocking_report.pdf',
}

const USGS_SOURCE = {
  name: 'USGS',
  href: 'https://waterdata.usgs.gov',
}

export function buildNyRiverRows(gauges: GaugeView[], stateLabel: string): FishingWaterRow[] {
  const rows: FishingWaterRow[] = []
  for (const gauge of gauges) {
    if (gauge.lat == null || gauge.lon == null) continue
    const name = plainWaterName(gauge.name)
    const flow = gauge.flowState === 'value' ? gauge.flow : null
    const temp = gauge.tempState === 'value' ? gauge.temp : null
    const verdict = gauge.verdict?.trim() ? gauge.verdict : null
    rows.push({
      id: `river-${gauge.site}`,
      name,
      state: 'ny',
      stateLabel,
      county: gauge.county,
      town: null,
      type: 'river',
      lat: gauge.lat,
      lon: gauge.lon,
      status: verdict,
      species: null,
      stockingInfo: null,
      regsText: null,
      sourceName: USGS_SOURCE.name,
      sourceHref: gauge.usgsHref ?? USGS_SOURCE.href,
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
      search: haystack(name, gauge.name, gauge.county, gauge.region, gauge.site, verdict, flow, temp, 'river', 'ny'),
    })
  }
  return rows
}

export function buildLakeRows(lakes: FishingLake[], state: FreshwaterState, stateLabel: string): FishingWaterRow[] {
  return lakes.map((lake) => {
      const name = plainWaterName(lake.name)
      return {
        id: `lake-${lake.id}`,
        name,
        state,
        stateLabel,
        county: lake.county,
        town: null,
        type: 'lake' as const,
        lat: lake.lat,
        lon: lake.lon,
        status: lake.species,
        species: lake.species,
        stockingInfo: null,
        regsText: null,
        sourceName: NY_LAKES_SOURCE.name,
        sourceHref: NY_LAKES_SOURCE.href,
        updatedAt: null,
        acres: lake.acres,
        note: lake.note,
        description: null,
        accessType: null,
        photoHref: null,
        linkOnly: false,
        href: null,
        external: false,
        usgsHref: null,
        site: null,
        launch: lake.launch,
        when: null,
        number: null,
        search: haystack(name, lake.county, lake.species, lake.launch, lake.note, lake.acres, 'lake', stateLabel),
      }
    })
}

export function buildNyStockingRows(rows: ActualStocking[], year: string | null, locate: (name: string, county: string | null) => { lat: number; lon: number } | null): FishingWaterRow[] {
  return rows.map((row) => {
    const name = plainWaterName(row.waterbody)
    const point = locate(name, row.county)
    return {
      id: `ny-stock-${row.id}`,
      name,
      state: 'ny' as const,
      stateLabel: 'NY',
      county: row.county,
      town: row.town,
      type: 'stocking' as const,
      lat: point?.lat ?? null,
      lon: point?.lon ?? null,
      status: row.when,
      species: row.species,
      stockingInfo: row.when,
      regsText: null,
      sourceName: NY_STOCKING_SOURCE.name,
      sourceHref: NY_STOCKING_SOURCE.href,
      updatedAt: year ? `${year} season file` : null,
      acres: null,
      note: null,
      description: null,
      accessType: null,
      photoHref: null,
      linkOnly: false,
      href: null,
      external: false,
      usgsHref: null,
      site: null,
      launch: null,
      when: row.when,
      number: row.number,
      search: haystack(name, row.county, row.town, row.species, row.when, row.number, 'stocking', 'ny'),
    }
  })
}

export function buildMeStockingRows(rows: MaineStockingRow[], locate: (name: string, county: string | null) => { lat: number; lon: number } | null): FishingWaterRow[] {
  return rows.map((row, index) => {
    const name = plainWaterName(row.water)
    const point = locate(name, row.county)
    return {
      id: `me-stock-${row.date}-${row.water}-${index}`,
      name,
      state: 'me' as const,
      stateLabel: 'ME',
      county: row.county,
      town: row.town,
      type: 'stocking' as const,
      lat: point?.lat ?? null,
      lon: point?.lon ?? null,
      status: row.date,
      species: row.species,
      stockingInfo: row.date,
      regsText: null,
      sourceName: ME_STOCKING_SOURCE.name,
      sourceHref: ME_STOCKING_SOURCE.href,
      updatedAt: row.date,
      acres: null,
      note: null,
      description: null,
      accessType: null,
      photoHref: null,
      linkOnly: false,
      href: null,
      external: false,
      usgsHref: null,
      site: null,
      launch: null,
      when: row.date,
      number: row.quantity,
      search: haystack(name, row.county, row.town, row.species, row.date, row.quantity, 'stocking', 'me'),
    }
  })
}

export function buildNjWaterRows(rows: NjDashboardRow[]): FishingWaterRow[] {
  return rows.map((row) => {
    const label = FISHING_WATER_TYPE_LABEL[row.kind]
    return {
      id: row.id,
      name: plainWaterName(row.name),
      state: 'nj' as const,
      stateLabel: 'NJ',
      county: row.county,
      town: row.town,
      type: row.kind,
      lat: row.lat,
      lon: row.lon,
      status: row.status,
      species: null,
      stockingInfo: row.stockingInfo,
      regsText: row.regsText,
      sourceName: row.sourceName,
      sourceHref: row.sourceHref,
      updatedAt: null,
      acres: row.acres,
      note: row.description,
      description: row.description,
      accessType: row.accessType,
      photoHref: row.photoHref,
      linkOnly: false,
      href: row.href,
      external: Boolean(row.href),
      usgsHref: null,
      site: null,
      launch: row.accessType,
      when: row.when,
      number: row.number,
      search: haystack(
        row.name,
        row.water,
        row.county,
        row.town,
        row.description,
        row.stockingInfo,
        row.regsText,
        row.sourceName,
        label,
        'nj',
      ),
    }
  })
}

export function buildNyDecWaterRows(dec: NyDecDashboardRow[]): FishingWaterRow[] {
  return dec.map((row) => {
    const type = row.kind
    const label = FISHING_WATER_TYPE_LABEL[type]
    return {
      id: row.id,
      name: plainWaterName(row.name),
      state: 'ny' as const,
      stateLabel: 'NY',
      county: row.county,
      town: row.town,
      type,
      lat: row.lat,
      lon: row.lon,
      status: row.status,
      species: null,
      stockingInfo: row.stockingInfo,
      regsText: row.regsText,
      sourceName: NY_DEC_SOURCE.name,
      sourceHref: row.sourceHref,
      updatedAt: null,
      acres: null,
      note: null,
      description: row.description,
      accessType: row.accessType,
      photoHref: row.photoHref,
      linkOnly: false,
      href: null,
      external: false,
      usgsHref: null,
      site: null,
      launch: null,
      when: null,
      number: null,
      search: haystack(row.name, row.water, row.county, row.town, row.description, row.stockingInfo, row.regsText, label, 'ny', 'dec'),
    }
  })
}

export function buildNhWaterRows(dec: NhDashboardRow[]): FishingWaterRow[] {
  return dec.map((row) => ({
    id: row.id,
    name: plainWaterName(row.name),
    state: 'nh',
    stateLabel: 'NH',
    county: row.county,
    town: row.town,
    type: row.kind,
    lat: row.lat,
    lon: row.lon,
    status: row.status,
    species: row.species,
    stockingInfo: row.stockingInfo,
    regsText: row.regsText,
    sourceName: row.sourceName,
    sourceHref: row.sourceHref,
    updatedAt: null,
    acres: row.acres,
    note: row.note,
    description: row.description,
    accessType: row.accessType,
    photoHref: null,
    linkOnly: false,
    href: row.href,
    external: Boolean(row.href?.startsWith('http')),
    usgsHref: null,
    site: null,
    launch: row.launch,
    when: row.when,
    number: row.number,
    search: haystack(
      row.name,
      row.water,
      row.county,
      row.town,
      row.description,
      row.stockingInfo,
      row.regsText,
      row.species,
      row.status,
      row.note,
      row.acres,
      'nh',
    ),
  }))
}

export function buildMaWaterRows(rows: MaDashboardRow[]): FishingWaterRow[] {
  return rows.map((row) => {
    const type = maGisKindToType(row.gisKind)
    const label = FISHING_WATER_TYPE_LABEL[type]
    return {
      id: row.id,
      name: plainWaterName(row.name),
      state: 'ma',
      stateLabel: 'MA',
      county: null,
      town: row.town,
      type,
      lat: row.lat,
      lon: row.lon,
      status: row.status,
      species: null,
      stockingInfo: row.stockingInfo,
      regsText: null,
      sourceName: row.sourceName,
      sourceHref: row.sourceHref,
      updatedAt: row.sourceNote,
      acres: null,
      note: null,
      description: row.description,
      accessType: row.accessType,
      photoHref: null,
      linkOnly: false,
      href: row.featureHref,
      external: Boolean(row.featureHref && row.featureHref !== row.sourceHref),
      usgsHref: null,
      site: null,
      launch: row.launch,
      when: row.stockingInfo?.split(' · ')[0] ?? null,
      number: null,
      search: haystack(row.name, row.water, row.town, row.description, row.stockingInfo, label, 'ma'),
    }
  })
}

export function paGisKindToWaterType(kind: FishingGisKind): FishingWaterType {
  switch (kind) {
    case 'wild_trout_stream':
      return 'wild_trout'
    case 'trout_reproduction':
      return 'trout_stream'
    case 'stocked_stream':
      return 'stocking'
    case 'special_regulation':
      return 'special_regulation'
    case 'special_regulation_lake':
      return 'lake'
    case 'best_fishing_stream':
      return 'trout_stream'
    case 'best_fishing_lake':
      return 'lake'
    case 'fishing_facility':
      return 'hatchery'
    case 'fishing_pier':
      return 'fishing_pier'
    case 'boat_launch':
      return 'boat_launch'
    case 'fishing_access':
      return 'fishing_access'
    default:
      return 'trout_stream'
  }
}

export function buildPaWaterRows(rows: PaPfbcDashboardRow[]): FishingWaterRow[] {
  return rows.map((row) => {
    const type = paGisKindToWaterType(row.gisKind)
    const sourceName = row.sourceNote ? `${row.sourceName} · ${row.sourceNote}` : row.sourceName
    return {
      id: row.id,
      name: plainWaterName(row.name),
      state: 'pa',
      stateLabel: 'PA',
      county: row.county,
      town: row.town,
      type,
      lat: row.lat,
      lon: row.lon,
      status: row.status,
      species: type === 'lake' ? row.description : null,
      stockingInfo: row.stockingInfo,
      regsText: row.regsText,
      sourceName,
      sourceHref: row.sourceHref,
      updatedAt: row.sourceNote,
      acres: row.acres,
      note: row.description,
      description: row.description,
      accessType: row.accessType,
      photoHref: null,
      linkOnly: false,
      href: row.href,
      external: Boolean(row.href),
      usgsHref: null,
      site: null,
      launch: type === 'boat_launch' ? row.accessType : null,
      when: type === 'stocking' ? row.stockingInfo : null,
      number: null,
      search: haystack(
        row.name,
        row.water,
        row.county,
        row.town,
        row.description,
        row.stockingInfo,
        row.regsText,
        row.sourceName,
        sourceName,
        FISHING_WATER_TYPE_LABEL[type],
        'pa',
      ),
    }
  })
}

export function buildVtWaterRows(rows: VtDashboardRow[]): FishingWaterRow[] {
  return rows.map((row) => {
    const type = vtGisKindToType(row.gisKind)
    const label = FISHING_WATER_TYPE_LABEL[type]
    const displayName =
      row.gisKind === 'fishing_access' || row.gisKind === 'family_fishing' || row.gisKind === 'fishing_facility'
        ? row.name
        : row.water ?? row.name
    return {
      id: row.id,
      name: plainWaterName(displayName),
      state: 'vt',
      stateLabel: 'VT',
      county: row.county,
      town: row.town,
      type,
      lat: row.lat,
      lon: row.lon,
      status: row.status,
      species: row.species,
      stockingInfo: null,
      regsText: row.regsText,
      sourceName: row.sourceName,
      sourceHref: row.sourceHref,
      updatedAt: row.sourceNote,
      acres: null,
      note: row.gisKind === 'fishing_facility' ? row.description : null,
      description: row.description,
      accessType: row.accessType,
      photoHref: null,
      linkOnly: false,
      href: row.featureHref,
      external: Boolean(row.featureHref),
      usgsHref: null,
      site: null,
      launch: row.launch,
      when: null,
      number: null,
      search: haystack(row.name, row.water, row.county, row.town, row.description, row.species, row.regsText, label, 'vt'),
    }
  })
}

export function buildCtWaterRows(rows: CtDashboardRow[]): FishingWaterRow[] {
  return rows.map((row) => {
    let type: FishingWaterType
    switch (row.kind) {
      case 'boat_launch':
        type = 'boat_launch'
        break
      case 'stocking_stream':
        type = 'stocking'
        break
      case 'stocked_lake':
      case 'fma_lake':
      case 'enhanced_fishing':
        type = 'lake'
        break
      case 'fma_stream':
        type = 'special_regulation'
        break
      case 'coastal_access':
        type = 'coastal_access'
        break
      default:
        type = 'lake'
    }
    return {
      id: row.id,
      name: plainWaterName(row.name),
      state: 'ct',
      stateLabel: 'CT',
      county: row.county,
      town: row.town,
      type,
      lat: row.lat,
      lon: row.lon,
      status: row.status,
      species: row.species,
      stockingInfo: row.stockingInfo,
      regsText: row.regsText,
      sourceName: CT_DEEP_SOURCE.name,
      sourceHref: row.sourceHref,
      updatedAt: row.when,
      acres: null,
      note: row.description,
      description: row.description,
      accessType: row.accessType,
      photoHref: null,
      linkOnly: false,
      href: row.sourceHref !== CT_DEEP_SOURCE.href ? row.sourceHref : null,
      external: Boolean(row.sourceHref && row.sourceHref !== CT_DEEP_SOURCE.href),
      usgsHref: null,
      site: null,
      launch: row.launch,
      when: row.when,
      number: null,
      search: haystack(row.name, row.county, row.town, row.species, row.stockingInfo, row.regsText, row.status, row.description, type, 'ct', 'deep'),
    }
  })
}

export function buildMeDashboardWaterRows(rows: MeDashboardRow[]): FishingWaterRow[] {
  return rows.map((row) => {
    const label = FISHING_WATER_TYPE_LABEL[row.kind]
    return {
      id: row.id,
      name: plainWaterName(row.name),
      state: 'me',
      stateLabel: 'ME',
      county: row.county,
      town: row.town,
      type: row.kind,
      lat: row.lat,
      lon: row.lon,
      status: row.status,
      species: row.species,
      stockingInfo: row.stockingInfo,
      regsText: row.regsText,
      sourceName: row.sourceName,
      sourceHref: row.sourceHref,
      updatedAt: null,
      acres: null,
      note: row.sourceNote,
      description: row.description,
      accessType: row.accessType,
      photoHref: null,
      linkOnly: false,
      href: row.href,
      external: Boolean(row.href),
      usgsHref: null,
      site: null,
      launch: row.kind === 'boat_launch' ? row.accessType : null,
      when: null,
      number: null,
      search: haystack(
        row.name,
        row.water,
        row.county,
        row.town,
        row.description,
        row.stockingInfo,
        row.regsText,
        row.status,
        row.species,
        label,
        'me',
      ),
    }
  })
}

export function buildRiWaterRows(rows: RiDashboardRow[]): FishingWaterRow[] {
  return rows.map((row) => ({
    id: row.id,
    name: plainWaterName(row.name),
    state: 'ri',
    stateLabel: 'RI',
    county: null,
    town: row.town,
    type: row.kind,
    lat: row.lat,
    lon: row.lon,
    status: row.status,
    species: row.species,
    stockingInfo: row.stockingInfo,
    regsText: null,
    sourceName: row.sourceName,
    sourceHref: row.sourceHref,
    updatedAt: null,
    acres: row.acres,
    note: null,
    description: row.description,
    accessType: row.accessType,
    photoHref: null,
    linkOnly: false,
    href: row.sourceHref,
    external: true,
    usgsHref: null,
    site: null,
    launch: row.launch,
    when: row.kind === 'stocking' ? row.stockingInfo : null,
    number: null,
    search: haystack(
      row.name,
      row.water,
      row.town,
      row.description,
      row.stockingInfo,
      row.species,
      row.accessType,
      row.status,
      FISHING_WATER_TYPE_LABEL[row.kind],
      'ri',
    ),
  }))
}

export function buildSaltwaterGisRows(
  features: GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[],
): FishingWaterRow[] {
  const rows: FishingWaterRow[] = []
  for (const feature of features) {
    const props = feature.properties
    if (!props) continue
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const type = gisKindToWaterType(props.kind)
    const stateLabel = fishingStateLabel(props.state)
    const sourceName = props.sourceNote
      ? `${FISHING_STATE_ATTRIBUTION[props.source]} · ${props.sourceNote}`
      : FISHING_STATE_ATTRIBUTION[props.source]
    const linkOnly = type === 'ocean_area' || type === 'artificial_reef' || type === 'consumption_advisory'
    const name = plainWaterName(props.name)
    const id = String(feature.id ?? `${props.source}-${props.kind}-${props.objectId}`)
    const placeHref = linkOnly
      ? null
      : type === 'tide_station' && props.objectId
        ? `/fishing/saltwater/station/${encodeURIComponent(String(props.objectId))}`
        : `/fishing/saltwater/place/${encodeURIComponent(id)}`
    rows.push({
      id,
      name,
      state: null,
      stateLabel,
      county: null,
      town: null,
      type,
      lat: point.lat,
      lon: point.lon,
      status: props.detail?.trim() ? props.detail : null,
      species: null,
      stockingInfo: null,
      regsText: props.regulation ?? null,
      sourceName,
      sourceHref: props.href || GIS_SOURCE_PAGE[props.source] || props.href,
      updatedAt: null,
      acres: null,
      note: props.water ?? null,
      description: props.detail ?? null,
      accessType: null,
      photoHref: null,
      linkOnly,
      href: placeHref ?? props.href ?? null,
      external: placeHref ? false : Boolean(props.href),
      usgsHref: null,
      site: props.objectId,
      launch: null,
      when: null,
      number: null,
      search: haystack(name, props.water, props.detail, props.sourceNote, stateLabel, FISHING_WATER_TYPE_LABEL[type]),
    })
  }
  return rows
}

export function buildShoreSpotRows(spots: ShoreSpot[]): FishingWaterRow[] {
  return spots.map((spot) => ({
    id: `shore-${spot.slug}`,
    name: spot.name,
    state: 'ny',
    stateLabel: 'NY',
    county: 'Richmond',
    town: 'Staten Island',
    type: 'coastal_access' as const,
    lat: spot.lat,
    lon: spot.lon,
    status: spot.access,
    species: null,
    stockingInfo: null,
    regsText: null,
    sourceName: 'NYC Parks / NPS / NYS DEC (curated shore spots)',
    sourceHref: 'https://www.dec.ny.gov/things-to-do/saltwater-fishing',
    updatedAt: '2026-10-17',
    acres: null,
    note: null,
    description: spot.access,
    accessType: 'Shore',
    photoHref: null,
    linkOnly: false,
    href: `/fishing/saltwater/place/shore-${spot.slug}`,
    external: false,
    usgsHref: null,
    site: spot.slug,
    launch: null,
    when: null,
    number: null,
    search: haystack(spot.name, spot.access, 'staten island', 'ny', 'shore'),
  }))
}

export function buildParkingWaterRows(areas: ParkingArea[]): FishingWaterRow[] {
  return areas.flatMap((area) => {
    if (area.lat == null || area.lon == null) return []
    return [{
      id: `parking-${area.id}`,
      name: plainWaterName(area.water),
      state: 'ny' as const,
      stateLabel: 'NY',
      county: area.county,
      town: area.town,
      type: 'angler_parking' as const,
      lat: area.lat,
      lon: area.lon,
      status: area.stocked,
      species: area.troutPresent,
      stockingInfo: null,
      regsText: null,
      sourceName: NY_PFR_SOURCE.name,
      sourceHref: NY_PFR_SOURCE.href,
      updatedAt: null,
      acres: null,
      note: area.road,
      description: null,
      accessType: null,
      photoHref: null,
      linkOnly: false,
      href: area.mapHref,
      external: Boolean(area.mapHref),
      usgsHref: null,
      site: null,
      launch: null,
      when: null,
      number: area.parkingNumber,
      search: haystack(area.water, area.town, area.county, area.road, area.stocked, area.troutPresent, 'parking', 'ny'),
    }]
  })
}
