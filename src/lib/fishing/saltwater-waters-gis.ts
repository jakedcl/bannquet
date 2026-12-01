import { unstable_cache } from 'next/cache'
import { STATE_VIEW_BOUNDS } from '@/lib/backcountry/state-bbox'
import { fishingCoopsActiveForBbox } from '@/lib/fishing/fishing-coastal-bbox'
import type { FishingGisKind, FishingGisProperties, FishingGisSourceId } from '@/lib/fishing/fishing-gis-types'
import { getFishingSource } from '@/lib/fishing/fishing-source-registry'
import { FISHING_STATE_ATTRIBUTION } from '@/lib/fishing/fishing-gis-types'
import {
  CT_DEEP_FISHING_URL,
  ME_IFW_FISHING_URL,
  NJ_FW_FISHING_URL,
  RI_DEM_FISHING_URL,
} from '@/lib/fishing/fishing-source-meta'
import { MA_LICENSE_URL } from '@/lib/backcountry/sources'
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry'
import { COOPS_NE_TIDE_CATALOG } from '@/lib/fishing/coops-tide-catalog'
import { coopsStationHref } from '@/lib/fishing/coops-tide-catalog'

export type SaltwaterGisFeature = GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>

const SALTWATER_SOURCE_KINDS = new Set<FishingGisKind>([
  'coastal_access',
  'tide_station',
  'fish_consumption_advisory',
  'ocean_fishing_area',
  'artificial_reef',
])

const COASTAL_ACCESS_KINDS = new Set<FishingGisKind>(['boat_launch', 'fishing_pier', 'fishing_access'])

const SOURCE_BBOX: Partial<Record<FishingGisSourceId, string>> = {
  nj: STATE_VIEW_BOUNDS.NJ.join(','),
  ct: STATE_VIEW_BOUNDS.CT.join(','),
  ri: STATE_VIEW_BOUNDS.RI.join(','),
  me: STATE_VIEW_BOUNDS.ME.join(','),
  ma: STATE_VIEW_BOUNDS.MA.join(','),
}

const SOURCE_INFO: Partial<Record<FishingGisSourceId, string>> = {
  nj: NJ_FW_FISHING_URL,
  ct: CT_DEEP_FISHING_URL,
  ri: RI_DEM_FISHING_URL,
  me: ME_IFW_FISHING_URL,
  ma: MA_LICENSE_URL,
}

const DASHBOARD_ZOOM = 12

function pointInSaltwaterCoast(lat: number, lon: number): boolean {
  const pad = 0.02
  const bbox = `${lon - pad},${lat - pad},${lon + pad},${lat + pad}`
  return fishingCoopsActiveForBbox(bbox)
}

function coastalAccessDetail(detail: string | undefined): boolean {
  return Boolean(detail && /\bcoastal\b/i.test(detail))
}

function keepFeature(kind: FishingGisKind, lat: number, lon: number, detail?: string): boolean {
  if (SALTWATER_SOURCE_KINDS.has(kind)) return true
  if (!COASTAL_ACCESS_KINDS.has(kind)) return false
  return coastalAccessDetail(detail) || pointInSaltwaterCoast(lat, lon)
}

function coopsCatalogFeatures(): SaltwaterGisFeature[] {
  return COOPS_NE_TIDE_CATALOG.map((station) => ({
    type: 'Feature',
    id: `coops-tide-${station.id}`,
    geometry: { type: 'Point', coordinates: [station.lon, station.lat] },
    properties: {
      kind: 'tide_station',
      name: station.name,
      source: 'coops',
      href: coopsStationHref(station.id),
      objectId: station.id,
      detail: station.waterTemp ? 'NOAA station with water temperature' : 'NOAA tide station',
      sourceNote: 'NOAA CO-OPS',
      state: station.state as FishingGisProperties['state'],
    },
  }))
}

async function loadSourceFeatures(id: FishingGisSourceId): Promise<SaltwaterGisFeature[]> {
  const bbox = SOURCE_BBOX[id]
  const def = getFishingSource(id)
  if (!bbox || !def) return []
  const result = await def.loader({ bbox, zoom: DASHBOARD_ZOOM })
  const kept: SaltwaterGisFeature[] = []
  for (const feature of result.features) {
    const props = feature.properties
    if (!props) continue
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    if (!keepFeature(props.kind, point.lat, point.lon, props.detail)) continue
    kept.push(feature as SaltwaterGisFeature)
  }
  return kept
}

export type SaltwaterGisLoad = {
  features: SaltwaterGisFeature[]
  sourceNotes: { id: FishingGisSourceId; name: string; href: string; count: number }[]
  problems: string[]
}

export async function fetchSaltwaterGis(): Promise<SaltwaterGisLoad> {
  const ids: FishingGisSourceId[] = ['nj', 'ct', 'ri', 'me', 'ma']
  const problems: string[] = []
  const featureById = new Map<string, SaltwaterGisFeature>()
  const counts: Partial<Record<FishingGisSourceId, number>> = {}

  const loaded = await Promise.all(
    ids.map(async (id) => {
      try {
        const rows = await loadSourceFeatures(id)
        return { id, ok: true as const, rows }
      } catch (error) {
        console.error('Saltwater GIS did not load', id, error)
        problems.push(`${FISHING_STATE_ATTRIBUTION[id]} data is unavailable.`)
        return { id, ok: false as const, rows: [] as SaltwaterGisFeature[] }
      }
    }),
  )
  for (const { id, rows } of loaded) {
    counts[id] = rows.length
    for (const feature of rows) {
      const key = String(feature.id ?? feature.properties.objectId)
      featureById.set(key, feature)
    }
  }

  const tideCatalog = coopsCatalogFeatures()
  for (const feature of tideCatalog) {
    const key = String(feature.id)
    if (!featureById.has(key)) featureById.set(key, feature)
  }
  counts.coops = tideCatalog.length

  const sourceNotes = ids
    .filter((id) => (counts[id] ?? 0) > 0)
    .map((id) => ({
      id,
      name: FISHING_STATE_ATTRIBUTION[id],
      href: SOURCE_INFO[id] ?? '',
      count: counts[id] ?? 0,
    }))

  if ((counts.coops ?? 0) > 0) {
    sourceNotes.push({
      id: 'coops',
      name: FISHING_STATE_ATTRIBUTION.coops,
      href: 'https://tidesandcurrents.noaa.gov/',
      count: counts.coops ?? 0,
    })
  }

  return { features: [...featureById.values()], sourceNotes, problems }
}

export const loadSaltwaterGisFeatures = unstable_cache(fetchSaltwaterGis, ['saltwater-waters-gis-v2'], {
  revalidate: 6 * 3600,
})