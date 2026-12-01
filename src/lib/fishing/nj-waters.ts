import { unstable_cache } from 'next/cache'
import { nameFromFields, queryArcgisGeoJson } from '@/lib/backcountry/arcgis-geojson'
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox'
import { STATE_VIEW_BOUNDS } from '@/lib/backcountry/state-bbox'
import {
  njCloseToHomeDetail,
  njCloseToHomeKind,
  njConsumptionAdvisoryDetail,
  njPublicAccessDetail,
  njPublicAccessKind,
  njStockedRegulation,
  njStockedStreamDetail,
} from '@/lib/fishing/fishing-detail'
import type { FishingWaterType } from '@/lib/fishing/fishing-waters'
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry'
import { NJ_CONSUMPTION_ADVISORY_URL, NJ_FW_FISHING_URL } from '@/lib/fishing/fishing-source-meta'
import { outsideFetch } from '@/lib/outside-fetch'

const NJ_ADMIN_URL =
  'https://mapsdep.nj.gov/arcgis/rest/services/Features/Environmental_admin/MapServer'
const NJ_MON_URL = 'https://mapsdep.nj.gov/arcgis/rest/services/Features/Environmental_mon/MapServer'

export const NJ_STOCKED_WATERS_SOURCE = {
  name: 'NJDEP trout stocked waters (Feb 2022)',
  href: 'https://www.nj.gov/dep/fgw/trtinfo_spring.htm',
}

export const NJ_STOCKING_SCHEDULE_SOURCE = {
  name: 'NJDEP trout stocking schedule',
  href: 'https://dep.nj.gov/njfw/fishing/freshwater/spring-trout-stocking/',
}

export const NJ_CLOSE_TO_HOME_SOURCE = {
  name: 'NJDEP Great Fishing Close to Home',
  href: NJ_FW_FISHING_URL,
}

export const NJ_PUBLIC_ACCESS_SOURCE = {
  name: 'NJDEP public access',
  href: NJ_FW_FISHING_URL,
}

export const NJ_ADVISORY_SOURCE = {
  name: 'NJDEP fish consumption advisories',
  href: NJ_CONSUMPTION_ADVISORY_URL,
}

/** Full New Jersey envelope for the freshwater dashboard (not saltwater board). */
export const NJ_WATERS_DASHBOARD_BBOX = STATE_VIEW_BOUNDS.NJ.join(',')

export type NjDashboardRow = {
  id: string
  kind: FishingWaterType
  name: string
  water: string | null
  county: string | null
  town: string | null
  lat: number
  lon: number
  description: string | null
  accessType: string | null
  photoHref: string | null
  sourceHref: string
  sourceName: string
  stockingInfo: string | null
  regsText: string | null
  status: string | null
  acres: string | null
  when: string | null
  number: string | null
  href: string | null
}

function text(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function httpUrl(value: unknown): string | null {
  const raw = text(value)
  if (!raw) return null
  try {
    const url = new URL(raw)
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.toString() : null
  } catch {
    return null
  }
}

function acresLabel(value: unknown): string | null {
  if (typeof value === 'number' && value > 0) return `${Math.round(value)} acres`
  return null
}

function stockingWhen(period: unknown, dates: unknown): string | null {
  const p = text(period)
  const d = text(dates)
  if (!p && !d) return null
  if (p && d) return `${p} · ${d}`
  return p ?? d
}

function closeToHomeType(props: Record<string, unknown>): FishingWaterType {
  const gisKind = njCloseToHomeKind(props)
  return gisKind === 'boat_launch' ? 'boat_launch' : 'lake'
}

function publicAccessType(props: Record<string, unknown>): FishingWaterType {
  const gisKind = njPublicAccessKind(props)
  if (gisKind === 'fishing_pier') return 'fishing_pier'
  if (gisKind === 'boat_launch') return 'boat_launch'
  return 'lake'
}

async function queryArcgisTable(
  serviceRoot: string,
  layerId: number,
  outFields: string,
  where = '1=1',
): Promise<Record<string, unknown>[]> {
  const url = new URL(`${serviceRoot}/${layerId}/query`)
  url.searchParams.set('f', 'json')
  url.searchParams.set('where', where)
  url.searchParams.set('outFields', outFields)
  url.searchParams.set('returnGeometry', 'false')
  url.searchParams.set('resultRecordCount', '2000')
  const response = await outsideFetch(
    url,
    { headers: { Accept: 'application/json', 'User-Agent': 'Bannquet (admin@bannquet.com)' } },
    20_000,
  )
  if (!response.ok) throw new Error(`ArcGIS table ${layerId} failed ${response.status}`)
  const body = (await response.json()) as { features?: { attributes: Record<string, unknown> }[]; error?: unknown }
  if (body.error) throw new Error(`ArcGIS table ${layerId} error`)
  return (body.features ?? []).map((feature) => feature.attributes ?? {})
}

type StockedLakeRef = {
  name: string
  lat: number
  lon: number
  acres: string | null
  regsText: string | null
}

type StockedStreamRef = {
  name: string
  lat: number
  lon: number
  regsText: string | null
  stockingInfo: string | null
}

export function njScheduleLakeRows(
  lakes: Map<number, StockedLakeRef>,
  schedules: Record<string, unknown>[],
): NjDashboardRow[] {
  const rows: NjDashboardRow[] = []
  for (const attrs of schedules) {
    const lakeId = typeof attrs.LAKE_ID === 'number' ? attrs.LAKE_ID : Number(attrs.LAKE_ID)
    if (!Number.isFinite(lakeId)) continue
    const lake = lakes.get(lakeId)
    if (!lake) continue
    const objectId = text(attrs.OBJECTID) ?? `${lakeId}-${text(attrs.PERIOD)}`
    const when = stockingWhen(attrs.PERIOD, attrs.DATES)
    const num = typeof attrs.NUM_TROUT === 'number' ? attrs.NUM_TROUT : null
    if (!when || num == null || num <= 0) continue
    rows.push({
      id: `njf-schedule-lake-${objectId}`,
      kind: 'stocking',
      name: lake.name,
      water: lake.name,
      county: null,
      town: null,
      lat: lake.lat,
      lon: lake.lon,
      description: null,
      accessType: null,
      photoHref: null,
      sourceHref: NJ_STOCKING_SCHEDULE_SOURCE.href,
      sourceName: NJ_STOCKING_SCHEDULE_SOURCE.name,
      stockingInfo: when,
      regsText: lake.regsText,
      status: when,
      acres: lake.acres,
      when,
      number: String(num),
      href: NJ_STOCKING_SCHEDULE_SOURCE.href,
    })
  }
  return rows
}

export function njScheduleStreamRows(
  streams: Map<number, StockedStreamRef>,
  schedules: Record<string, unknown>[],
): NjDashboardRow[] {
  const rows: NjDashboardRow[] = []
  for (const attrs of schedules) {
    const streamId = typeof attrs.STREAM_ID === 'number' ? attrs.STREAM_ID : Number(attrs.STREAM_ID)
    if (!Number.isFinite(streamId)) continue
    const stream = streams.get(streamId)
    if (!stream) continue
    const objectId = text(attrs.OBJECTID) ?? `${streamId}-${text(attrs.PERIOD)}`
    const when = stockingWhen(attrs.PERIOD, attrs.DATES)
    const num = typeof attrs.NUM_TROUT === 'number' ? attrs.NUM_TROUT : null
    if (!when || num == null || num <= 0) continue
    rows.push({
      id: `njf-schedule-stream-${objectId}`,
      kind: 'stocking',
      name: stream.name,
      water: stream.name,
      county: null,
      town: null,
      lat: stream.lat,
      lon: stream.lon,
      description: null,
      accessType: null,
      photoHref: null,
      sourceHref: NJ_STOCKING_SCHEDULE_SOURCE.href,
      sourceName: NJ_STOCKING_SCHEDULE_SOURCE.name,
      stockingInfo: when,
      regsText: stream.regsText,
      status: when,
      acres: null,
      when,
      number: String(num),
      href: NJ_STOCKING_SCHEDULE_SOURCE.href,
    })
  }
  return rows
}

export async function fetchNjDashboardRows(): Promise<NjDashboardRow[]> {
  const bbox = parseBackcountryBbox(NJ_WATERS_DASHBOARD_BBOX)
  if (!bbox) return []
  const tuning = { zoom: 10, bbox, offsetScale: 2 }
  const rows: NjDashboardRow[] = []

  const [
    stockedStreams,
    stockedLakes,
    closeToHome,
    publicAccess,
    advisories,
    lakeSchedules,
    streamSchedules,
  ] = await Promise.all([
    queryArcgisGeoJson({
      serviceRoot: NJ_ADMIN_URL,
      layerId: 35,
      where: '1=1',
      outFields: 'OBJECTID,NAME,GNIS_NAME,CLOSURES,STREAM_ID',
      tuning,
      bbox,
      resultRecordCount: 500,
      throwOnError: true,
    }),
    queryArcgisGeoJson({
      serviceRoot: NJ_ADMIN_URL,
      layerId: 36,
      where: '1=1',
      outFields: 'OBJECTID,WATERBODY,GNIS_NAME,CLOSURES,ACRES,LAKE_ID',
      tuning,
      bbox,
      resultRecordCount: 500,
      throwOnError: true,
    }),
    queryArcgisGeoJson({
      serviceRoot: NJ_ADMIN_URL,
      layerId: 22,
      where: '1=1',
      outFields: 'OBJECTID,WATERBODY,NEAREST_TOWN,OWNER,OUTBOARD_ALLOWED,CAR_TOP_LAUNCH,BOAT_RAMP,PERMIT_REQ,ACRES',
      tuning,
      bbox,
      resultRecordCount: 2000,
      throwOnError: true,
    }),
    queryArcgisGeoJson({
      serviceRoot: NJ_ADMIN_URL,
      layerId: 7,
      where: "(REVIEW_TYPE IS NULL OR REVIEW_TYPE = 'Public') AND (PIER = 'Yes' OR BOATLNCH = 'Yes' OR FISHING = 'Yes')",
      outFields: 'OBJECTID,FISHING,PIER,BOATLNCH,PARKING,ACCESS_TYP,MUN_LABEL,COUNTY_LAB,STREET',
      tuning,
      bbox,
      resultRecordCount: 2000,
      throwOnError: true,
    }),
    queryArcgisGeoJson({
      serviceRoot: NJ_MON_URL,
      layerId: 1,
      where: '1=1',
      outFields: 'OBJECTID,WATERBODYNAME,DOCLINK,SITETYPE',
      tuning,
      bbox,
      resultRecordCount: 2000,
      throwOnError: true,
    }),
    queryArcgisTable(NJ_ADMIN_URL, 37, 'OBJECTID,PERIOD,DATES,NUM_TROUT,LAKE_ID'),
    queryArcgisTable(NJ_ADMIN_URL, 38, 'OBJECTID,PERIOD,DATES,NUM_TROUT,STREAM_ID'),
  ])

  const lakeRefs = new Map<number, StockedLakeRef>()
  const streamRefs = new Map<number, StockedStreamRef>()

  for (const feature of stockedLakes) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const lakeId = typeof props.LAKE_ID === 'number' ? props.LAKE_ID : Number(props.LAKE_ID)
    const objectId = text(props.OBJECTID) ?? '0'
    const name = nameFromFields(props, ['WATERBODY', 'GNIS_NAME'], 'Stocked trout lake')
    const regsText = njStockedRegulation(props.CLOSURES) || null
    const acres = acresLabel(props.ACRES)
    if (Number.isFinite(lakeId)) {
      lakeRefs.set(lakeId, { name, lat: point.lat, lon: point.lon, acres, regsText })
    }
    rows.push({
      id: `njf-stocked_lake-${objectId}`,
      kind: 'lake',
      name,
      water: name,
      county: null,
      town: null,
      lat: point.lat,
      lon: point.lon,
      description: 'On NJ trout stocking list',
      accessType: null,
      photoHref: null,
      sourceHref: NJ_STOCKED_WATERS_SOURCE.href,
      sourceName: NJ_STOCKED_WATERS_SOURCE.name,
      stockingInfo: 'On NJ trout stocking list (schedule on NJ Fish & Wildlife site)',
      regsText,
      status: acres,
      acres,
      when: null,
      number: null,
      href: NJ_STOCKED_WATERS_SOURCE.href,
    })
  }

  for (const feature of stockedStreams) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const streamId = typeof props.STREAM_ID === 'number' ? props.STREAM_ID : Number(props.STREAM_ID)
    const objectId = text(props.OBJECTID) ?? '0'
    const name = nameFromFields(props, ['NAME', 'GNIS_NAME'], 'Stocked trout stream')
    const regsText = njStockedRegulation(props.CLOSURES) || null
    const stockingInfo = njStockedStreamDetail(props) || null
    if (Number.isFinite(streamId)) {
      streamRefs.set(streamId, { name, lat: point.lat, lon: point.lon, regsText, stockingInfo })
    }
    rows.push({
      id: `njf-stocked_stream-${objectId}`,
      kind: 'trout_stream',
      name,
      water: name,
      county: null,
      town: null,
      lat: point.lat,
      lon: point.lon,
      description: stockingInfo,
      accessType: null,
      photoHref: null,
      sourceHref: NJ_STOCKED_WATERS_SOURCE.href,
      sourceName: NJ_STOCKED_WATERS_SOURCE.name,
      stockingInfo,
      regsText,
      status: 'Stocked trout water',
      acres: null,
      when: null,
      number: null,
      href: NJ_STOCKED_WATERS_SOURCE.href,
    })
  }

  rows.push(...njScheduleLakeRows(lakeRefs, lakeSchedules))
  rows.push(...njScheduleStreamRows(streamRefs, streamSchedules))

  for (const feature of closeToHome) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.OBJECTID) ?? '0'
    const type = closeToHomeType(props)
    const name = nameFromFields(props, ['WATERBODY'], 'Fishing water')
    const town = text(props.NEAREST_TOWN)
    const detail = njCloseToHomeDetail(props)
    rows.push({
      id: `njf-${type === 'boat_launch' ? 'boat_launch' : 'fishing_access'}-${objectId}`,
      kind: type,
      name,
      water: name,
      county: null,
      town,
      lat: point.lat,
      lon: point.lon,
      description: detail,
      accessType: type === 'boat_launch' ? 'Boat ramp' : 'Shore / car-top access',
      photoHref: null,
      sourceHref: NJ_CLOSE_TO_HOME_SOURCE.href,
      sourceName: NJ_CLOSE_TO_HOME_SOURCE.name,
      stockingInfo: null,
      regsText: null,
      status: text(props.OWNER),
      acres: acresLabel(props.ACRES),
      when: null,
      number: null,
      href: NJ_CLOSE_TO_HOME_SOURCE.href,
    })
  }

  for (const feature of publicAccess) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.OBJECTID) ?? '0'
    const type = publicAccessType(props)
    const gisKind = njPublicAccessKind(props)
    const street = text(props.STREET)
    const name = street || nameFromFields(props, ['MUN_LABEL'], 'Public access')
    const county = text(props.COUNTY_LAB)
    const town = text(props.MUN_LABEL)
    const detail = njPublicAccessDetail(props)
    rows.push({
      id: `njf-${gisKind}-${objectId}`,
      kind: type,
      name,
      water: town ? `${town}, NJ` : null,
      county,
      town,
      lat: point.lat,
      lon: point.lon,
      description: detail,
      accessType: text(props.ACCESS_TYP),
      photoHref: null,
      sourceHref: NJ_PUBLIC_ACCESS_SOURCE.href,
      sourceName: NJ_PUBLIC_ACCESS_SOURCE.name,
      stockingInfo: null,
      regsText: null,
      status: detail.split(' · ')[0] ?? null,
      acres: null,
      when: null,
      number: null,
      href: NJ_PUBLIC_ACCESS_SOURCE.href,
    })
  }

  for (const feature of advisories) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.OBJECTID) ?? '0'
    const name = nameFromFields(props, ['WATERBODYNAME'], 'Fish consumption advisory')
    const doc = text(props.DOCLINK)
    const href = httpUrl(doc) ?? NJ_ADVISORY_SOURCE.href
    const detail = njConsumptionAdvisoryDetail(props)
    rows.push({
      id: `njf-fish_consumption_advisory-${objectId}`,
      kind: 'special_regulation',
      name,
      water: name,
      county: null,
      town: null,
      lat: point.lat,
      lon: point.lon,
      description: detail,
      accessType: text(props.SITETYPE),
      photoHref: null,
      sourceHref: href,
      sourceName: NJ_ADVISORY_SOURCE.name,
      stockingInfo: null,
      regsText: 'Fish consumption advisory — check current advisories before eating fish',
      status: 'Consumption advisory',
      acres: null,
      when: null,
      number: null,
      href,
    })
  }

  return rows
}

export const loadNjDashboardRows = unstable_cache(fetchNjDashboardRows, ['nj-waters-dashboard-v1'], {
  revalidate: 21_600,
})