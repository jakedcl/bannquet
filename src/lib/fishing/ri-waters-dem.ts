import { unstable_cache } from 'next/cache'
import { nameFromFields, queryArcgisGeoJson, textProp } from '@/lib/backcountry/arcgis-geojson'
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox'
import { STATE_VIEW_BOUNDS } from '@/lib/backcountry/state-bbox'
import {
  riAccessDetail,
  riAccessKind,
  riCrmcDetail,
  riStockedLakeDetail,
  riStockedStreamDetail,
  riStockingPointDetail,
} from '@/lib/fishing/fishing-detail'
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry'
import type { FishingWaterType } from '@/lib/fishing/fishing-waters'
import { RI_DEM_FISHING_URL } from '@/lib/fishing/fishing-source-meta'

/** Full Rhode Island envelope — statewide dashboard read (not zoom-gated like the map). */
export const RI_WATERS_DASHBOARD_BBOX = STATE_VIEW_BOUNDS.RI.join(',')

const RI_SERVICE =
  'https://risegis.ri.gov/hosting/rest/services/ridem/Outdoor_Recreation_Map_v4/FeatureServer'

export type RiDashboardRow = {
  id: string
  kind: FishingWaterType
  name: string
  water: string | null
  town: string | null
  lat: number
  lon: number
  description: string | null
  accessType: string | null
  stockingInfo: string | null
  species: string | null
  acres: string | null
  launch: string | null
  status: string | null
  sourceHref: string
  sourceName: string
}

function text(value: unknown): string | null {
  const raw = textProp(value)
  return raw && raw.trim() ? raw.trim() : null
}

function num(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return text(value)
}

const DASHBOARD_POINT_TUNING = { offsetScale: 3 }
const DASHBOARD_LINE_TUNING = { offsetScale: 6 }
const DASHBOARD_FILL_TUNING = { offsetScale: 9 }

/** Uncached fetch — used in tests and wrapped by loadRiDashboardRows. */
export async function fetchRiDashboardRows(): Promise<RiDashboardRow[]> {
  const parsed = parseBackcountryBbox(RI_WATERS_DASHBOARD_BBOX)
  if (!parsed) return []
  const bbox = parsed
  const pointTuning = { zoom: 8, bbox, ...DASHBOARD_POINT_TUNING }

  const [accessRaw, crmcRaw, stockPtsRaw, riversRaw, lakesRaw] = await Promise.all([
    queryArcgisGeoJson({
      serviceRoot: RI_SERVICE,
      layerId: 1,
      where: '1=1',
      outFields: 'OBJECTID,ID,NAME,TYPE,Wat_Ttp,RMP_CNS,RMP_CND,PARK,RSTRCTN',
      tuning: pointTuning,
      bbox,
      resultRecordCount: 500,
    }),
    queryArcgisGeoJson({
      serviceRoot: RI_SERVICE,
      layerId: 2,
      where: '1=1',
      outFields: 'OBJECTID,Name,Town,Means_of_A',
      tuning: pointTuning,
      bbox,
      resultRecordCount: 500,
    }),
    queryArcgisGeoJson({
      serviceRoot: RI_SERVICE,
      layerId: 3,
      where: '1=1',
      outFields: 'OBJECTID,Location,STK20',
      tuning: pointTuning,
      bbox,
      resultRecordCount: 300,
    }),
    queryArcgisGeoJson({
      serviceRoot: RI_SERVICE,
      layerId: 4,
      where: '1=1',
      outFields: 'OBJECTID,NAME,Trout',
      tuning: { zoom: 8, bbox, ...DASHBOARD_LINE_TUNING },
      bbox,
      resultRecordCount: 300,
    }),
    queryArcgisGeoJson({
      serviceRoot: RI_SERVICE,
      layerId: 5,
      where: '1=1',
      outFields: 'OBJECTID,NAME,Trout_Stk,ACRES,BoatRamp',
      tuning: { zoom: 8, bbox, ...DASHBOARD_FILL_TUNING },
      bbox,
      resultRecordCount: 200,
    }),
  ])

  const rows: RiDashboardRow[] = []

  for (const feature of accessRaw) {
    const props = feature.properties ?? {}
    const objectId = text(props.ID) ?? text(props.OBJECTID) ?? '0'
    const kind = riAccessKind(props)
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const typeField = text(props.TYPE)
    rows.push({
      id: `rif-${kind}-${objectId}`,
      kind,
      name: nameFromFields(props, ['NAME'], 'Fishing access'),
      water: text(props.Wat_Ttp),
      town: null,
      lat: point.lat,
      lon: point.lon,
      description: riAccessDetail(props) || null,
      accessType: typeField,
      stockingInfo: null,
      species: null,
      acres: null,
      launch: kind === 'boat_launch' ? typeField : null,
      status: text(props.RSTRCTN) ?? typeField,
      sourceHref: RI_DEM_FISHING_URL,
      sourceName: 'RI DEM fishing access (Outdoor Recreation Map v4)',
    })
  }

  for (const feature of crmcRaw) {
    const props = feature.properties ?? {}
    const objectId = text(props.OBJECTID) ?? '0'
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const town = text(props.Town)
    rows.push({
      id: `rif-coastal_access-${objectId}`,
      kind: 'coastal_access',
      name: nameFromFields(props, ['Name'], 'Shoreline access'),
      water: town ? `${town}, RI` : null,
      town,
      lat: point.lat,
      lon: point.lon,
      description: riCrmcDetail(props) || null,
      accessType: text(props.Means_of_A),
      stockingInfo: null,
      species: null,
      acres: null,
      launch: null,
      status: text(props.Means_of_A),
      sourceHref: RI_DEM_FISHING_URL,
      sourceName: 'RI DEM CRMC shoreline access (same map)',
    })
  }

  for (const feature of stockPtsRaw) {
    const props = feature.properties ?? {}
    const objectId = text(props.OBJECTID) ?? '0'
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const stk = text(props.STK20)
    rows.push({
      id: `rif-stocked_water-${objectId}`,
      kind: 'stocking',
      name: nameFromFields(props, ['Location'], 'Trout stocking site'),
      water: text(props.Location),
      town: null,
      lat: point.lat,
      lon: point.lon,
      description: riStockingPointDetail(props) || null,
      accessType: null,
      stockingInfo: stk ? `Stocking class: ${stk}` : 'RI DEM trout stocking location',
      species: stk,
      acres: null,
      launch: null,
      status: stk,
      sourceHref: RI_DEM_FISHING_URL,
      sourceName: 'RI DEM trout stocking points (same map)',
    })
  }

  for (const feature of riversRaw) {
    const props = feature.properties ?? {}
    const objectId = text(props.OBJECTID) ?? '0'
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const trout = text(props.Trout)
    rows.push({
      id: `rif-stocked_stream-${objectId}`,
      kind: 'stocking',
      name: nameFromFields(props, ['NAME'], 'Stocked trout river'),
      water: text(props.NAME),
      town: null,
      lat: point.lat,
      lon: point.lon,
      description: riStockedStreamDetail(props) || null,
      accessType: null,
      stockingInfo: trout ? `Trout: ${trout}` : 'RI DEM trout-stocked river',
      species: trout,
      acres: null,
      launch: null,
      status: trout,
      sourceHref: RI_DEM_FISHING_URL,
      sourceName: 'RI DEM trout-stocked rivers (same map)',
    })
  }

  for (const feature of lakesRaw) {
    const props = feature.properties ?? {}
    const objectId = text(props.OBJECTID) ?? '0'
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const trout = text(props.Trout_Stk)
    const ramp = text(props.BoatRamp)
    const acres = num(props.ACRES)
    rows.push({
      id: `rif-stocked_lake-${objectId}`,
      kind: 'lake',
      name: nameFromFields(props, ['NAME'], 'Stocked trout lake'),
      water: text(props.NAME),
      town: null,
      lat: point.lat,
      lon: point.lon,
      description: riStockedLakeDetail(props) || null,
      accessType: null,
      stockingInfo: trout ? `Stocking: ${trout}` : null,
      species: trout,
      acres,
      launch: ramp && !/^no$/i.test(ramp) ? ramp : null,
      status: trout,
      sourceHref: RI_DEM_FISHING_URL,
      sourceName: 'RI DEM trout-stocked lakes (same map)',
    })
  }

  return rows
}

export const loadRiDashboardRows = unstable_cache(fetchRiDashboardRows, ['ri-waters-dem-dashboard-v1'], {
  revalidate: 86_400,
})