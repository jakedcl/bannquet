import { unstable_cache } from 'next/cache'
import { STATE_VIEW_BOUNDS } from '@/lib/backcountry/state-bbox'
import { VT_ANR_INFO_URL } from '@/lib/backcountry/sources'
import type { FishingGisKind } from '@/lib/fishing/fishing-gis-types'
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry'
import { loadVtFishing } from '@/lib/fishing/vt-fishing'
const VT_DASHBOARD_BBOX = STATE_VIEW_BOUNDS.VT.join(',')

export type VtDashboardRow = {
  id: string
  gisKind: FishingGisKind
  name: string
  water: string | null
  county: string | null
  town: string | null
  lat: number
  lon: number
  description: string | null
  accessType: string | null
  launch: string | null
  species: string | null
  regsText: string | null
  status: string | null
  sourceName: string
  sourceHref: string
  featureHref: string | null
  sourceNote: string | null
}

const VT_ACCESS_SOURCE = {
  name: 'VT ANR tourism GIS (access sites)',
  href: VT_ANR_INFO_URL,
}

const VT_ATLAS_SOURCE = {
  name: 'VT ANR Fish & Wildlife Atlas',
  href: VT_ANR_INFO_URL,
}

function sourceForKind(kind: FishingGisKind): { name: string; href: string } {
  if (kind === 'fishing_access') return VT_ACCESS_SOURCE
  return VT_ATLAS_SOURCE
}

export async function fetchVtDashboardRows(): Promise<VtDashboardRow[]> {
  const load = await loadVtFishing({ bbox: VT_DASHBOARD_BBOX, zoom: 10 })
  const rows: VtDashboardRow[] = []
  for (const feature of load.features) {
    const props = feature.properties
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const source = sourceForKind(props.kind)
    const id = typeof feature.id === 'string' ? feature.id : `vtf-${props.kind}-${props.objectId}`
    const regLine = props.regulation?.trim()
      ? `${props.regulation.trim()} Check current Vermont regulations.`
      : null
    rows.push({
      id,
      gisKind: props.kind,
      name: props.name,
      water: props.water ?? null,
      county: props.county ?? null,
      town: props.town ?? null,
      lat: point.lat,
      lon: point.lon,
      description: props.detail ?? null,
      accessType: props.accessLabel ?? null,
      launch: props.rampType ?? null,
      species: props.species ?? null,
      regsText: regLine,
      status: props.kind === 'wild_trout' ? props.detail ?? null : null,
      sourceName: props.sourceNote ? `${source.name} (${props.sourceNote})` : source.name,
      sourceHref: source.href,
      featureHref: props.href !== VT_ANR_INFO_URL ? props.href : null,
      sourceNote: props.sourceNote ?? null,
    })
  }
  return rows
}

export const loadVtDashboardRows = unstable_cache(fetchVtDashboardRows, ['vt-waters-dashboard-v1'], {
  revalidate: 86_400,
})

export const VT_STOCKING_SCHEDULE_LINK = {
  label: 'Stocking schedule',
  href: 'https://anrweb.vt.gov/FWD/FW/FishStockingSchedule.aspx',
  note: 'Vermont Fish and Wildlife. The map does not include a current-season stocking GIS layer (2021 atlas data is stale and skipped).',
}

export const VT_REGS_LINK = {
  label: 'Fishing regulations',
  href: 'https://vtfishandwildlife.com/fish/fishing-regulations',
  note: 'Vermont Fish and Wildlife.',
}