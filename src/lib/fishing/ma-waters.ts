import { unstable_cache } from 'next/cache'
import { STATE_VIEW_BOUNDS } from '@/lib/backcountry/state-bbox'
import { MA_LICENSE_URL } from '@/lib/backcountry/sources'
import type { FishingGisKind } from '@/lib/fishing/fishing-gis-types'
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry'
import { loadMaFishing, MA_STOCKING_INFO_URL } from '@/lib/fishing/ma-fishing'

const MA_DASHBOARD_BBOX = STATE_VIEW_BOUNDS.MA.join(',')

export type MaDashboardRow = {
  id: string
  gisKind: FishingGisKind
  name: string
  water: string | null
  town: string | null
  lat: number
  lon: number
  description: string | null
  accessType: string | null
  launch: string | null
  stockingInfo: string | null
  status: string | null
  sourceName: string
  sourceHref: string
  featureHref: string | null
  sourceNote: string | null
}

const CFR_SOURCE = {
  name: 'MassWildlife Coldwater Fisheries Resources (MassGIS)',
  href: MA_LICENSE_URL,
}

const OFBA_SOURCE = {
  name: 'MassWildlife Office of Fishing & Boating Access (MassGIS)',
  href: MA_LICENSE_URL,
}

const STOCKING_SOURCE = {
  name: 'MassWildlife trout stocking map',
  href: MA_STOCKING_INFO_URL,
}

function townFromWater(water: string | undefined): string | null {
  if (!water) return null
  const match = water.match(/^(.+?),\s*MA$/i)
  return (match ? match[1] : water).trim() || null
}

function rampFromDetail(detail: string | undefined): string | null {
  if (!detail) return null
  const match = detail.match(/([^·]+ ramp)/i)
  return match ? match[1].trim() : null
}

function accessLabel(detail: string | undefined): string | null {
  if (!detail) return null
  const head = detail.split(' · ')[0]?.trim()
  return head || null
}

function sourceForKind(
  kind: FishingGisKind,
  sourceNote: string | undefined,
): { name: string; href: string } {
  if (kind === 'trout_stream') {
    return sourceNote ? { name: `${CFR_SOURCE.name} — ${sourceNote}`, href: CFR_SOURCE.href } : CFR_SOURCE
  }
  if (kind === 'stocked_water' || kind === 'stocking_planned') {
    return sourceNote ? { name: `${STOCKING_SOURCE.name} — ${sourceNote}`, href: STOCKING_SOURCE.href } : STOCKING_SOURCE
  }
  return sourceNote ? { name: `${OFBA_SOURCE.name} — ${sourceNote}`, href: OFBA_SOURCE.href } : OFBA_SOURCE
}

function statusForKind(kind: FishingGisKind, detail: string | undefined): string | null {
  if (kind === 'trout_stream') return 'Coldwater fishery'
  if (kind === 'stocked_water') return 'Stocked this season'
  if (kind === 'stocking_planned') return 'On plan, not yet stocked'
  if (!detail) return null
  const head = detail.split(' · ')[0]?.trim()
  return head || null
}

export async function fetchMaDashboardRows(): Promise<MaDashboardRow[]> {
  const load = await loadMaFishing({ bbox: MA_DASHBOARD_BBOX, zoom: 10 })
  const rows: MaDashboardRow[] = []
  for (const feature of load.features) {
    const props = feature.properties
    if (
      props.kind !== 'trout_stream'
      && props.kind !== 'fishing_access'
      && props.kind !== 'boat_launch'
      && props.kind !== 'fishing_pier'
      && props.kind !== 'stocked_water'
      && props.kind !== 'stocking_planned'
    ) {
      continue
    }
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const source = sourceForKind(props.kind, props.sourceNote)
    const id = typeof feature.id === 'string' ? feature.id : `maf-${props.kind}-${props.objectId}`
    const town = townFromWater(props.water)
    const detail = props.detail?.trim() || null
    rows.push({
      id,
      gisKind: props.kind,
      name: props.name,
      water: props.water ?? null,
      town,
      lat: point.lat,
      lon: point.lon,
      description: detail,
      accessType: props.kind === 'trout_stream' || props.kind === 'stocked_water' || props.kind === 'stocking_planned'
        ? null
        : accessLabel(detail ?? undefined),
      launch: props.kind === 'boat_launch' || props.kind === 'fishing_pier' || props.kind === 'fishing_access'
        ? rampFromDetail(detail ?? undefined)
        : null,
      stockingInfo: props.kind === 'stocked_water' || props.kind === 'stocking_planned' ? detail : null,
      status: statusForKind(props.kind, detail ?? undefined),
      sourceName: source.name,
      sourceHref: source.href,
      featureHref: props.href,
      sourceNote: props.sourceNote ?? null,
    })
  }
  return rows
}

export const loadMaDashboardRows = unstable_cache(fetchMaDashboardRows, ['ma-waters-dashboard-v1'], {
  revalidate: 6 * 3600,
})