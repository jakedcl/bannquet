import {
  buildSaltwaterGisRows,
  buildShoreSpotRows,
  FISHING_WATER_TYPE_LABEL,
  type FishingWaterRow,
  type FishingWaterType,
} from '@/lib/fishing/fishing-waters'
import type { SaltwaterGisFeature } from '@/lib/fishing/saltwater-waters-gis'
import { COOPS_NE_TIDE_CATALOG, type CoopsTideStation } from '@/lib/fishing/coops-tide-catalog'
import {
  nearestSensorWithinFrom,
  nearestTideWithinFrom,
  type SaltwaterSensorLink,
  type SaltwaterTideLink,
} from '@/lib/fishing/saltwater-tide-link'
import { SHORE_SPOTS } from '@/lib/fishing/shore-spots'

export type SaltwaterStateFilter = 'all' | 'ny' | 'nj' | 'ct' | 'ma' | 'ri' | 'me'

export const SALTWATER_STATE_FILTERS: { code: SaltwaterStateFilter; label: string }[] = [
  { code: 'all', label: 'All' },
  { code: 'ny', label: 'NY' },
  { code: 'nj', label: 'NJ' },
  { code: 'ct', label: 'CT' },
  { code: 'ri', label: 'RI' },
  { code: 'ma', label: 'MA' },
  { code: 'me', label: 'ME' },
]

const STATE_NAMES: Record<string, SaltwaterStateFilter> = {
  all: 'all',
  ny: 'ny',
  nj: 'nj',
  ct: 'ct',
  ri: 'ri',
  ma: 'ma',
  me: 'me',
}

export function readSaltwaterState(raw: string | undefined): SaltwaterStateFilter {
  const key = raw?.trim().toLowerCase() ?? 'all'
  return STATE_NAMES[key] ?? 'all'
}

export type SaltwaterBrowseView = 'spots' | 'tides' | 'map'

export function saltwaterHref(state: SaltwaterStateFilter, view: SaltwaterBrowseView = 'spots'): string {
  const params = new URLSearchParams()
  if (state !== 'all') params.set('state', state)
  if (view !== 'spots') params.set('view', view)
  const query = params.toString()
  return query ? `/fishing/saltwater?${query}` : '/fishing/saltwater'
}

/**
 * The Fishing spots table is places you stand and fish. Tide stations (their own table), ocean areas,
 * reefs and advisory pins are not spots.
 */
export const SALTWATER_SPOT_TYPES: ReadonlySet<FishingWaterType> = new Set<FishingWaterType>([
  'coastal_access',
  'fishing_access',
  'fishing_pier',
  'boat_launch',
])

export type SaltwaterRow = {
  id: string
  name: string
  stateLabel: string
  kind: string
  lat: number
  lon: number
  status: string | null
  county: string | null
  town: string | null
  /** Nearest tide station within the cutoff, with miles. Null shows a dash. */
  tide: SaltwaterTideLink | null
  /** Nearest live water-temperature sensor within the cutoff, with miles. Null shows a dash. */
  sensor: SaltwaterSensorLink | null
  sourceName: string
  sourceHref: string
  href: string | null
  external: boolean
  linkOnly: boolean
  search: string
}

function haystack(...parts: (string | null | undefined)[]): string {
  return parts.filter((part) => part && part.trim()).join(' ').toLowerCase()
}

function stateMatches(filter: SaltwaterStateFilter, label: string): boolean {
  if (filter === 'all') return true
  return label.toLowerCase() === filter
}

function fromWater(row: FishingWaterRow, stations: readonly CoopsTideStation[]): SaltwaterRow | null {
  if (row.lat == null || row.lon == null) return null
  const tide = nearestTideWithinFrom(stations, row.lat, row.lon)
  const sensor = nearestSensorWithinFrom(stations, row.lat, row.lon)
  return {
    id: row.id,
    name: row.name,
    stateLabel: row.stateLabel,
    kind: FISHING_WATER_TYPE_LABEL[row.type],
    lat: row.lat,
    lon: row.lon,
    status: row.status,
    county: row.county,
    town: row.town,
    tide,
    sensor,
    sourceName: row.sourceName,
    sourceHref: row.sourceHref,
    href: row.href,
    external: row.external,
    linkOnly: row.linkOnly,
    search: haystack(row.search, tide?.label, sensor?.label, FISHING_WATER_TYPE_LABEL[row.type]),
  }
}

function dedupeRows(rows: FishingWaterRow[]): FishingWaterRow[] {
  const seen = new Set<string>()
  const out: FishingWaterRow[] = []
  for (const row of rows) {
    if (seen.has(row.id)) continue
    seen.add(row.id)
    out.push(row)
  }
  return out
}

export function assembleSaltwaterRows(
  state: SaltwaterStateFilter,
  features: SaltwaterGisFeature[],
  stations: readonly CoopsTideStation[] = COOPS_NE_TIDE_CATALOG,
): { rows: SaltwaterRow[] } {
  const waters = dedupeRows([
    ...buildSaltwaterGisRows(features).filter((row) => SALTWATER_SPOT_TYPES.has(row.type)),
    ...buildShoreSpotRows(SHORE_SPOTS),
  ])
  const rows = waters
    .map((row) => fromWater(row, stations))
    .filter((row): row is SaltwaterRow => row != null && stateMatches(state, row.stateLabel))
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }))
  return { rows }
}

export function saltwaterTypeKind(type: FishingWaterType): string {
  return FISHING_WATER_TYPE_LABEL[type]
}