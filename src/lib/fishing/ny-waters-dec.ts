import { unstable_cache } from 'next/cache'
import { queryArcgisGeoJson } from '@/lib/backcountry/arcgis-geojson'
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox'
import { nyTroutDetail, nyTroutRegulation } from '@/lib/fishing/fishing-detail'
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry'
import { NY_DEC_FISHING_INFO_URL, NY_DEC_WATER_ACTIVITIES_URL } from '@/lib/fishing/ny-dec-types'

/** Inland NY minus Long Island and NYC — matches mountain dashboard data. */
export const NY_WATERS_DASHBOARD_BBOX = '-75.35,41.65,-73.05,45.05'

export type NyDecDashboardRow = {
  id: string
  kind: 'trout_stream' | 'special_regulation' | 'boat_launch' | 'fishing_pier'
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
  stockingInfo: string | null
  regsText: string | null
  status: string | null
}

const LINE_OUT =
  'OBJECTID,WATER,DESCRIPTION,MGMTCAT,COMMENTS,RESTRICTIONS,SPEREGAREA,HARVESTREG,CRREG,SCHEDULE,TOTALTROUT,STOCKEDSPECIES'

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

function nameFrom(props: Record<string, unknown>, fields: string[], fallback: string): string {
  for (const field of fields) {
    const piece = text(props[field])
    if (piece) return piece
  }
  return fallback
}

export async function fetchNyDecDashboardRows(): Promise<NyDecDashboardRow[]> {
  const bbox = parseBackcountryBbox(NY_WATERS_DASHBOARD_BBOX)
  if (!bbox) return []
  const tuning = { zoom: 10, bbox }
  const rows: NyDecDashboardRow[] = []

  const [trout, special, piers, launches] = await Promise.all([
    queryArcgisGeoJson({
      serviceRoot: NY_DEC_WATER_ACTIVITIES_URL,
      layerId: 0,
      where: '1=1',
      outFields: LINE_OUT,
      tuning,
      bbox,
      resultRecordCount: 2000,
    }),
    queryArcgisGeoJson({
      serviceRoot: NY_DEC_WATER_ACTIVITIES_URL,
      layerId: 1,
      where: '1=1',
      outFields: LINE_OUT,
      tuning,
      bbox,
      resultRecordCount: 2000,
    }),
    queryArcgisGeoJson({
      serviceRoot: NY_DEC_WATER_ACTIVITIES_URL,
      layerId: 4,
      where: '1=1',
      outFields: 'OBJECTID,NAME,FACILITY,TOWN,COUNTY,ACCESS_TYP,DESCRIP,PHOTO_LINK',
      tuning,
      bbox,
      resultRecordCount: 2000,
    }),
    queryArcgisGeoJson({
      serviceRoot: NY_DEC_WATER_ACTIVITIES_URL,
      layerId: 5,
      where: '1=1',
      outFields: 'OBJECTID,WATERBODY,TOWN,COUNTY,COMMENTS,WEBLINK,ACCESS_TYP',
      tuning,
      bbox,
      resultRecordCount: 2000,
    }),
  ])

  for (const feature of trout) {
    const props = feature.properties ?? {}
    const objectId = text(props.OBJECTID) ?? '0'
    const water = text(props.WATER)
    const name = nameFrom(props, ['WATER', 'DESCRIPTION', 'MGMTCAT'], 'Trout stream')
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const stockingInfo = nyTroutDetail(props)
    const regsText = nyTroutRegulation(props)
    const status = text(props.MGMTCAT)
    rows.push({
      id: `ny-trout-${objectId}`,
      kind: 'trout_stream',
      name,
      water,
      county: null,
      town: null,
      lat: point.lat,
      lon: point.lon,
      description: text(props.DESCRIPTION),
      accessType: null,
      photoHref: null,
      sourceHref: NY_DEC_FISHING_INFO_URL,
      stockingInfo: stockingInfo || null,
      regsText: regsText || null,
      status,
    })
  }

  for (const feature of special) {
    const props = feature.properties ?? {}
    const objectId = text(props.OBJECTID) ?? '0'
    const water = text(props.WATER)
    const name = nameFrom(props, ['WATER', 'SPEREGAREA', 'DESCRIPTION'], 'Special regulations')
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const regsText = nyTroutRegulation(props)
    rows.push({
      id: `ny-spec-${objectId}`,
      kind: 'special_regulation',
      name,
      water,
      county: null,
      town: null,
      lat: point.lat,
      lon: point.lon,
      description: text(props.DESCRIPTION) ?? text(props.SPEREGAREA),
      accessType: null,
      photoHref: null,
      sourceHref: NY_DEC_FISHING_INFO_URL,
      stockingInfo: null,
      regsText: regsText || null,
      status: text(props.SPEREGAREA),
    })
  }

  for (const feature of piers) {
    const props = feature.properties ?? {}
    const objectId = text(props.OBJECTID) ?? '0'
    const name = nameFrom(props, ['NAME', 'FACILITY', 'DESCRIP'], 'Fishing pier')
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    rows.push({
      id: `ny-pier-${objectId}`,
      kind: 'fishing_pier',
      name,
      water: null,
      county: text(props.COUNTY),
      town: text(props.TOWN),
      lat: point.lat,
      lon: point.lon,
      description: text(props.DESCRIP),
      accessType: text(props.ACCESS_TYP) ?? text(props.FACILITY),
      photoHref: httpUrl(props.PHOTO_LINK),
      sourceHref: NY_DEC_FISHING_INFO_URL,
      stockingInfo: null,
      regsText: null,
      status: text(props.FACILITY),
    })
  }

  for (const feature of launches) {
    const props = feature.properties ?? {}
    const objectId = text(props.OBJECTID) ?? '0'
    const water = text(props.WATERBODY)
    const name = nameFrom(props, ['WATERBODY', 'TOWN', 'COMMENTS'], 'Boat launch')
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const weblink = httpUrl(props.WEBLINK)
    rows.push({
      id: `ny-launch-${objectId}`,
      kind: 'boat_launch',
      name,
      water,
      county: text(props.COUNTY),
      town: text(props.TOWN),
      lat: point.lat,
      lon: point.lon,
      description: text(props.COMMENTS),
      accessType: text(props.ACCESS_TYP),
      photoHref: null,
      sourceHref: weblink ?? NY_DEC_FISHING_INFO_URL,
      stockingInfo: null,
      regsText: null,
      status: text(props.ACCESS_TYP),
    })
  }

  return rows
}

export const loadNyDecDashboardRows = unstable_cache(fetchNyDecDashboardRows, ['ny-waters-dec-dashboard-v1'], {
  revalidate: 3600,
})