import { unstable_cache } from 'next/cache'
import { nameFromFields, queryArcgisGeoJson, textProp } from '@/lib/backcountry/arcgis-geojson'
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox'
import {
  ctCoastalDetail,
  ctEnhancedFishingDetail,
  ctFmaDetail,
  ctFmaRegulation,
  ctLaunchDetail,
  ctLaunchKind,
  ctStockedLakeDetail,
  ctStockedStreamDetail,
} from '@/lib/fishing/fishing-detail'
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry'
import { CT_DEEP_FISHING_URL } from '@/lib/fishing/fishing-source-meta'

/** Full Connecticut envelope for one cached dashboard fetch (matches `STATE_VIEW_BOUNDS.CT`). */
export const CT_WATERS_DASHBOARD_BBOX = '-73.73,40.98,-71.78,42.05'

const CT_ORG = 'https://services1.arcgis.com/FjPcSmEFuDYlIdKC/arcgis/rest/services'

const LAUNCH_URL = `${CT_ORG}/Connecticut_DEEP_Boat_Launches/FeatureServer`
const STOCKED_STREAMS_URL = `${CT_ORG}/Connecticut_Stocked_Streams/FeatureServer`
const STOCKED_LAKES_URL = `${CT_ORG}/Connecticut_Stocked_Lakes/FeatureServer`
const FMA_URL = `${CT_ORG}/Fisheries_management_Areas/FeatureServer`
const COASTAL_URL = `${CT_ORG}/CT_Coastal_Public_Access_Sites/FeatureServer`
const ENHANCED_URL = `${CT_ORG}/Enhanced_Fishing_1/FeatureServer`

export type CtDashboardRowKind =
  | 'boat_launch'
  | 'stocking_stream'
  | 'stocked_lake'
  | 'fma_stream'
  | 'fma_lake'
  | 'coastal_access'
  | 'enhanced_fishing'

export type CtDashboardRow = {
  id: string
  kind: CtDashboardRowKind
  name: string
  county: string | null
  town: string | null
  lat: number
  lon: number
  sourceHref: string
  stockingInfo: string | null
  regsText: string | null
  status: string | null
  description: string | null
  accessType: string | null
  launch: string | null
  when: string | null
  species: string | null
}

function text(value: unknown): string | null {
  const raw = textProp(value)
  return raw && raw.trim() ? raw.trim() : null
}

function officialCtLink(value: unknown, fallback = CT_DEEP_FISHING_URL): string {
  const link = text(value)
  if (link && /^https?:\/\/(www\.)?(portal\.ct\.gov|ctdeep)/i.test(link)) {
    return link.replace(/^http:\/\//i, 'https://')
  }
  return fallback
}

function stockWhen(props: Record<string, unknown>): string | null {
  const raw = props.STOCKING_TABLE_STOCKDATE
  const ms = typeof raw === 'number' ? raw : Number(raw)
  if (!Number.isFinite(ms) || ms < 1) return null
  try {
    return new Date(ms).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  } catch {
    return null
  }
}

function speciesFromMgt(props: Record<string, unknown>): string | null {
  const mgt = text(props.STOCKING_TABLE_MGT)
  if (!mgt || /^no special/i.test(mgt)) return null
  return mgt
}

export async function fetchCtDashboardRows(): Promise<CtDashboardRow[]> {
  const bbox = parseBackcountryBbox(CT_WATERS_DASHBOARD_BBOX)
  if (!bbox) return []
  const tuning = { zoom: 10, bbox }
  const rows: CtDashboardRow[] = []

  const [launches, streams, lakes, fmaLines, fmaLakes, coastal, enhanced] = await Promise.all([
    queryArcgisGeoJson({
      serviceRoot: LAUNCH_URL,
      layerId: 0,
      where: '1=1',
      outFields: 'OBJECTID,ACCESS_ID,LAUNCHNAME,LAUNCHTYPE,LINK',
      tuning,
      bbox,
      resultRecordCount: 200,
    }),
    queryArcgisGeoJson({
      serviceRoot: STOCKED_STREAMS_URL,
      layerId: 0,
      where: "STOCKING_TABLE_ACTIVE_SITE = 'Y'",
      outFields:
        'OBJECTID,STREAMS_WATERBODY,STREAMS_MAP_LINK,STOCKING_TABLE_STOCKDATE,STOCKING_TABLE_MGT,STOCKING_TABLE_TOWN,STOCKING_TABLE_COUNTY',
      tuning,
      bbox,
      resultRecordCount: 500,
    }),
    queryArcgisGeoJson({
      serviceRoot: STOCKED_LAKES_URL,
      layerId: 0,
      where: "STOCKING_TABLE_ACTIVE_SITE = 'Y'",
      outFields:
        'OBJECTID,LAKES_WATERBODY,LAKES_MAP_LINK,STOCKING_TABLE_STOCKDATE,STOCKING_TABLE_MGT,STOCKING_TABLE_TOWN,STOCKING_TABLE_COUNTY',
      tuning,
      bbox,
      resultRecordCount: 500,
    }),
    queryArcgisGeoJson({
      serviceRoot: FMA_URL,
      layerId: 0,
      where: '1=1',
      outFields: 'OBJECTID,STREAM,FISH_TYPE,MGMT_AREA,COMMENT',
      tuning,
      bbox,
      resultRecordCount: 2000,
    }),
    queryArcgisGeoJson({
      serviceRoot: FMA_URL,
      layerId: 1,
      where: '1=1',
      outFields: 'OBJECTID,LAKE,FISH_TYPE,MGMT_AREA,COMMENT',
      tuning,
      bbox,
      resultRecordCount: 600,
    }),
    queryArcgisGeoJson({
      serviceRoot: COASTAL_URL,
      layerId: 0,
      where: '1=1',
      outFields: 'FID,SiteName,Town,SiteAddres,Fee,Directions,SiteWebsit,MapLink',
      tuning,
      bbox,
      resultRecordCount: 2000,
    }),
    queryArcgisGeoJson({
      serviceRoot: ENHANCED_URL,
      layerId: 0,
      where: "ONWEBGUIDE = 'Y'",
      outFields: 'FID,OBJECTID,SITENAME,County,City,Owner,CAG_Link',
      tuning,
      bbox,
      resultRecordCount: 200,
    }),
  ])

  for (const feature of launches) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const accessId = text(props.ACCESS_ID) ?? text(props.OBJECTID) ?? '0'
    const mapKind = ctLaunchKind(props)
    rows.push({
      id: `ctf-${mapKind}-${accessId}`,
      kind: 'boat_launch',
      name: nameFromFields(props, ['LAUNCHNAME'], 'Boat launch'),
      county: null,
      town: null,
      lat: point.lat,
      lon: point.lon,
      sourceHref: officialCtLink(props.LINK),
      stockingInfo: null,
      regsText: null,
      status: text(props.LAUNCHTYPE),
      description: ctLaunchDetail(props) || null,
      accessType: mapKind === 'fishing_access' ? text(props.LAUNCHTYPE) ?? 'Cartop / shore access' : text(props.LAUNCHTYPE),
      launch: text(props.LAUNCHTYPE),
      when: null,
      species: null,
    })
  }

  for (const feature of streams) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.OBJECTID) ?? '0'
    const stockedDetail = ctStockedStreamDetail(props)
    const when = stockWhen(props)
    rows.push({
      id: `ctf-stocked_stream-${objectId}`,
      kind: 'stocking_stream',
      name: nameFromFields(props, ['STREAMS_WATERBODY'], 'Stocked stream'),
      county: text(props.STOCKING_TABLE_COUNTY),
      town: text(props.STOCKING_TABLE_TOWN),
      lat: point.lat,
      lon: point.lon,
      sourceHref: officialCtLink(props.STREAMS_MAP_LINK, CT_DEEP_FISHING_URL),
      stockingInfo: stockedDetail || null,
      regsText: null,
      status: when ? `Last stocked ${when}` : 'Active stocking site',
      description: null,
      accessType: null,
      launch: null,
      when,
      species: speciesFromMgt(props),
    })
  }

  for (const feature of lakes) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.OBJECTID) ?? '0'
    const stockedDetail = ctStockedLakeDetail(props)
    const when = stockWhen(props)
    rows.push({
      id: `ctf-stocked_lake-${objectId}`,
      kind: 'stocked_lake',
      name: nameFromFields(props, ['LAKES_WATERBODY'], 'Stocked lake'),
      county: text(props.STOCKING_TABLE_COUNTY),
      town: text(props.STOCKING_TABLE_TOWN),
      lat: point.lat,
      lon: point.lon,
      sourceHref: officialCtLink(props.LAKES_MAP_LINK),
      stockingInfo: stockedDetail || null,
      regsText: null,
      status: when ? `Last stocked ${when}` : 'Active trout lake',
      description: null,
      accessType: null,
      launch: null,
      when,
      species: speciesFromMgt(props),
    })
  }

  for (const feature of fmaLines) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.OBJECTID) ?? '0'
    const reg = ctFmaRegulation(props)
    rows.push({
      id: `ctf-special_regulation-${objectId}`,
      kind: 'fma_stream',
      name: nameFromFields(props, ['STREAM', 'MGMT_AREA'], 'Fisheries management area'),
      county: null,
      town: null,
      lat: point.lat,
      lon: point.lon,
      sourceHref: CT_DEEP_FISHING_URL,
      stockingInfo: null,
      regsText: reg || null,
      status: text(props.FISH_TYPE),
      description: ctFmaDetail(props) || null,
      accessType: null,
      launch: null,
      when: null,
      species: text(props.FISH_TYPE),
    })
  }

  for (const feature of fmaLakes) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.OBJECTID) ?? '0'
    const reg = ctFmaRegulation(props)
    rows.push({
      id: `ctf-special_regulation_lake-${objectId}`,
      kind: 'fma_lake',
      name: nameFromFields(props, ['LAKE', 'MGMT_AREA'], 'Management lake'),
      county: null,
      town: null,
      lat: point.lat,
      lon: point.lon,
      sourceHref: CT_DEEP_FISHING_URL,
      stockingInfo: null,
      regsText: reg || null,
      status: text(props.FISH_TYPE),
      description: ctFmaDetail(props) || null,
      accessType: null,
      launch: null,
      when: null,
      species: text(props.FISH_TYPE),
    })
  }

  for (const feature of coastal) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.FID) ?? text(props.OBJECTID) ?? '0'
    const siteWeb = officialCtLink(props.SiteWebsit)
    const href = siteWeb !== CT_DEEP_FISHING_URL ? siteWeb : officialCtLink(props.MapLink)
    rows.push({
      id: `ctf-coastal_access-${objectId}`,
      kind: 'coastal_access',
      name: nameFromFields(props, ['SiteName'], 'Coastal access'),
      county: null,
      town: text(props.Town),
      lat: point.lat,
      lon: point.lon,
      sourceHref: href,
      stockingInfo: null,
      regsText: null,
      status: text(props.Fee) ? `Fee: ${text(props.Fee)}` : null,
      description: ctCoastalDetail(props) || null,
      accessType: 'Coastal public access',
      launch: null,
      when: null,
      species: null,
    })
  }

  for (const feature of enhanced) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.FID) ?? text(props.OBJECTID) ?? '0'
    rows.push({
      id: `ctf-best_fishing_lake-${objectId}`,
      kind: 'enhanced_fishing',
      name: nameFromFields(props, ['SITENAME'], 'Enhanced fishing site'),
      county: text(props.County),
      town: text(props.City),
      lat: point.lat,
      lon: point.lon,
      sourceHref: officialCtLink(props.CAG_Link),
      stockingInfo: null,
      regsText: null,
      status: 'CT DEEP enhanced fishing list',
      description: ctEnhancedFishingDetail(props) || null,
      accessType: null,
      launch: null,
      when: null,
      species: null,
    })
  }

  return rows
}

export const loadCtDashboardRows = unstable_cache(fetchCtDashboardRows, ['ct-waters-deep-dashboard-v1'], {
  revalidate: 3600,
})