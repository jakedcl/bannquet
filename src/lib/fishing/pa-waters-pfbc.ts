import { unstable_cache } from 'next/cache'
import { arcgisLayerIndex, layerNameDate, pickLayerByName } from '@/lib/backcountry/arcgis-layer-index'
import { geometryPrecisionForZoom, halfPixelDegrees, bboxCenterLat } from '@/lib/backcountry/arcgis-query'
import { nameFromFields, propByFieldName, textProp } from '@/lib/backcountry/arcgis-geojson'
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox'
import { STATE_VIEW_BOUNDS } from '@/lib/backcountry/state-bbox'
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry'
import { PA_PFBC_INFO_URL } from '@/lib/fishing/fishing-source-meta'
import type { FishingGisKind } from '@/lib/fishing/fishing-gis-types'
import { paAccessDetail, paAccessKind } from '@/lib/fishing/fishing-detail'
import {
  PA_PASDA_LAYERS,
  PASDA_PFBC_URL,
  type PasdaSpec,
} from '@/lib/fishing/pa-fishing'
import { outsideFetch } from '@/lib/outside-fetch'

/** Whole state envelope for dashboard loads (same as map routing). */
export const PA_WATERS_DASHBOARD_BBOX = STATE_VIEW_BOUNDS.PA.join(',')
const PFBC_ACCESS_URL =
  'https://services8.arcgis.com/qnunbWxvlJsj1oVm/arcgis/rest/services/Fishing_and_Boating_Access/FeatureServer'
const PASDA_PAGE = 1000
const ACCESS_PAGE = 2000
const ACCESS_SOURCE = 'PFBC fishing and boating access'
const ACCESS_LAYER_NOTE = 'Layer updated Nov 2022'
const PASDA_SOURCE = 'PASDA PAFishBoat'

export type PaPfbcDashboardRow = {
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
  stockingInfo: string | null
  regsText: string | null
  sourceHref: string
  sourceName: string
  sourceNote: string | null
  status: string | null
  acres: string | null
  href: string | null
}

type GeoJsonFeature = {
  type: 'Feature'
  geometry: GeoJSON.Geometry
  properties: Record<string, unknown>
}

type Props = Record<string, unknown>

function text(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : ''
}

function coordinate(value: unknown): number | null {
  const parsed = typeof value === 'number' ? value : typeof value === 'string' ? Number(value) : Number.NaN
  return Number.isFinite(parsed) ? parsed : null
}

function httpPaGov(value: unknown): string | null {
  const raw = text(value)
  if (!/^https:\/\/www\.pa\.gov\//.test(raw)) return null
  return raw
}

function officialLink(props: Props, fields: string[] | undefined): string {
  for (const field of fields ?? []) {
    const value = httpPaGov(propByFieldName(props, field))
    if (value) return value
  }
  return PA_PFBC_INFO_URL
}

function countyFrom(props: Props): string | null {
  return (
    textProp(propByFieldName(props, 'COUNTY'))
    ?? textProp(propByFieldName(props, 'COUNTY_NAM'))
    ?? textProp(propByFieldName(props, 'COUNTY_1'))
    ?? textProp(propByFieldName(props, 'County'))
    ?? textProp(propByFieldName(props, 'CountyStri'))
    ?? textProp(propByFieldName(props, 'CTNAME'))
    ?? null
  )
}

function pointFor(feature: GeoJsonFeature): { lat: number; lon: number } | null {
  const props = feature.properties ?? {}
  const lat = coordinate(propByFieldName(props, 'Lat') ?? propByFieldName(props, 'Latitude'))
  const lon = coordinate(propByFieldName(props, 'Long_') ?? propByFieldName(props, 'Longitude') ?? propByFieldName(props, 'Long'))
  if (lat != null && lon != null) return { lat, lon }
  return locationFromGeometry(feature.geometry)
}

async function queryArcgisPaged(args: {
  serviceRoot: string
  layerId: number
  where: string
  outFields: string
  bbox: [number, number, number, number]
  zoom: number
  pageSize: number
  maxRows?: number
}): Promise<GeoJsonFeature[]> {
  const collected: GeoJsonFeature[] = []
  let offset = 0
  const centerLat = bboxCenterLat(args.bbox)
  const offsetDegrees = halfPixelDegrees(args.zoom, centerLat)
  const precision = geometryPrecisionForZoom(args.zoom)
  const [w, s, e, n] = args.bbox

  while (true) {
    const url = new URL(`${args.serviceRoot}/${args.layerId}/query`)
    url.searchParams.set('f', 'geojson')
    url.searchParams.set('outSR', '4326')
    url.searchParams.set('where', args.where)
    url.searchParams.set('outFields', args.outFields)
    url.searchParams.set('returnGeometry', 'true')
    url.searchParams.set('resultRecordCount', String(args.pageSize))
    url.searchParams.set('resultOffset', String(offset))
    url.searchParams.set('geometryPrecision', String(precision))
    if (offsetDegrees > 0) url.searchParams.set('maxAllowableOffset', String(offsetDegrees))
    url.searchParams.set('geometry', `${w},${s},${e},${n}`)
    url.searchParams.set('geometryType', 'esriGeometryEnvelope')
    url.searchParams.set('inSR', '4326')
    url.searchParams.set('spatialRel', 'esriSpatialRelIntersects')

    const response = await outsideFetch(
      url,
      { headers: { Accept: 'application/json', 'User-Agent': 'Bannquet (admin@bannquet.com)' } },
      30_000,
    )
    if (!response.ok) throw new Error(`ArcGIS ${response.status} for ${args.serviceRoot}/${args.layerId}`)
    const body = (await response.json()) as { features?: GeoJsonFeature[] }
    const batch = Array.isArray(body.features) ? body.features : []
    if (batch.length === 0) break
    for (const feature of batch) collected.push(feature)
    if (batch.length < args.pageSize) break
    offset += batch.length
    if (args.maxRows != null && collected.length >= args.maxRows) break
  }

  return args.maxRows != null ? collected.slice(0, args.maxRows) : collected
}

function pasdaRow(
  spec: PasdaSpec,
  layerId: number,
  layerDate: string | null,
  feature: GeoJsonFeature,
): PaPfbcDashboardRow | null {
  const props = feature.properties ?? {}
  const point = pointFor(feature)
  if (!point) return null
  const objectId = String(propByFieldName(props, 'OBJECTID') ?? '')
  const name = nameFromFields(props, spec.nameFields, spec.fallback)
  const water = textProp(propByFieldName(props, 'WtrName')) ?? textProp(propByFieldName(props, 'GNIS_NAME'))
  const detail = spec.detail(props, layerDate)
  const regulation = spec.regulation?.(props) ?? ''
  const sourceNote = layerDate ? `${spec.list}, layer dated ${layerDate}` : `${spec.list} (no date on layer name)`
  const href = spec.href ? spec.href(props) : officialLink(props, spec.linkFields)
  const acresRaw = propByFieldName(props, 'AreaAcres')
  const acres =
    typeof acresRaw === 'number' && acresRaw > 0
      ? String(Math.round(acresRaw))
      : typeof acresRaw === 'string' && acresRaw.trim()
        ? acresRaw.trim()
        : null

  return {
    id: `paf-${spec.kind}-${layerId}-${objectId}`,
    gisKind: spec.kind,
    name,
    water,
    county: countyFrom(props),
    town: null,
    lat: point.lat,
    lon: point.lon,
    description: detail || null,
    accessType: null,
    stockingInfo: spec.kind === 'stocked_stream' ? detail || null : null,
    regsText: regulation || null,
    sourceHref: PA_PFBC_INFO_URL,
    sourceName: PASDA_SOURCE,
    sourceNote,
    status: spec.kind === 'wild_trout_stream' ? 'Wild trout' : spec.kind === 'stocked_stream' ? 'On stocking list' : null,
    acres,
    href: href === PA_PFBC_INFO_URL ? null : href,
  }
}

async function loadPasdaRows(bbox: [number, number, number, number]): Promise<PaPfbcDashboardRow[]> {
  const index = await arcgisLayerIndex(PASDA_PFBC_URL)
  const tuningZoom = 10
  const batches = await Promise.all(
    PA_PASDA_LAYERS.map(async (spec) => {
      const layer = pickLayerByName(index, spec.name)
      if (!layer) return []
      const layerDate = layerNameDate(layer.name)
      const raw = await queryArcgisPaged({
        serviceRoot: PASDA_PFBC_URL,
        layerId: layer.id,
        where: '1=1',
        outFields: spec.outFields,
        bbox,
        zoom: tuningZoom,
        pageSize: PASDA_PAGE,
      })
      return raw
        .map((feature) => pasdaRow(spec, layer.id, layerDate, feature))
        .filter((row): row is PaPfbcDashboardRow => row != null)
    }),
  )
  return batches.flat()
}

async function loadAccessRows(bbox: [number, number, number, number]): Promise<PaPfbcDashboardRow[]> {
  const raw = await queryArcgisPaged({
    serviceRoot: PFBC_ACCESS_URL,
    layerId: 20,
    where: '1=1',
    outFields:
      'FID,ACC_NAME,WATERBODY,MUNICPAL,COUNTY,OWNER,FEE,PIER,SHORE_FISH,RAMP,RAMP_PAVE,DOCK,HP_FullDes,Parking_Fu,Lat,Long_',
    bbox,
    zoom: 10,
    pageSize: ACCESS_PAGE,
  })
  const rows: PaPfbcDashboardRow[] = []
  for (const feature of raw) {
    const props = feature.properties ?? {}
    const point = pointFor(feature)
    if (!point) continue
    const kind = paAccessKind(props)
    const objectId = String(propByFieldName(props, 'FID') ?? '')
    const detail = paAccessDetail(props)
    rows.push({
      id: `paf-${kind}-${objectId}`,
      gisKind: kind,
      name: nameFromFields(props, ['ACC_NAME', 'WATERBODY'], 'Access site'),
      water: textProp(propByFieldName(props, 'WATERBODY')),
      county: textProp(propByFieldName(props, 'COUNTY')),
      town: textProp(propByFieldName(props, 'MUNICPAL')),
      lat: point.lat,
      lon: point.lon,
      description: detail || null,
      accessType: detail || null,
      stockingInfo: null,
      regsText: null,
      sourceHref: PA_PFBC_INFO_URL,
      sourceName: ACCESS_SOURCE,
      sourceNote: ACCESS_LAYER_NOTE,
      status: textProp(propByFieldName(props, 'WATERBODY')),
      acres: null,
      href: null,
    })
  }
  return rows
}

export async function fetchPaPfbcDashboardRows(): Promise<PaPfbcDashboardRow[]> {
  const bbox = parseBackcountryBbox(PA_WATERS_DASHBOARD_BBOX)
  if (!bbox) return []
  const [pasda, access] = await Promise.all([loadPasdaRows(bbox), loadAccessRows(bbox)])
  return [...pasda, ...access]
}

export const loadPaPfbcDashboardRows = unstable_cache(fetchPaPfbcDashboardRows, ['pa-waters-pfbc-dashboard-v1'], {
  revalidate: 3600,
})