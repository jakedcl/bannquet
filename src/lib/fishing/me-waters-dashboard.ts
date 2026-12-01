import { unstable_cache } from 'next/cache'
import { nameFromFields, queryArcgisGeoJson } from '@/lib/backcountry/arcgis-geojson'
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox'
import {
  meCoastalDetail,
  meHeritageDetail,
  meLaunchDetail,
  mePfasAdvisoryDetail,
} from '@/lib/fishing/fishing-detail'
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry'
import { ME_CONSUMPTION_ADVISORY_URL, ME_IFW_FISHING_URL } from '@/lib/fishing/fishing-source-meta'
import type { FishingWaterType } from '@/lib/fishing/fishing-waters'

/** Whole-state bbox for the freshwater dashboard (WGS84 west, south, east, north). */
export const ME_WATERS_DASHBOARD_BBOX = '-71.08,42.97,-66.90,47.46'

const LAUNCH_URL =
  'https://services1.arcgis.com/RbMX0mRVOFNTdLzd/ArcGIS/rest/services/Maine_GeoLibrary_Structure/FeatureServer'
const HABITAT_URL =
  'https://services1.arcgis.com/RbMX0mRVOFNTdLzd/arcgis/rest/services/Maine_Stream_Habitat_Viewer/FeatureServer'
const COASTAL_URL =
  'https://services1.arcgis.com/RbMX0mRVOFNTdLzd/arcgis/rest/services/Maine_Coastal_Public_Access_Sites_April_2026/FeatureServer'
const PFAS_URL =
  'https://services1.arcgis.com/RbMX0mRVOFNTdLzd/arcgis/rest/services/PFAS_Do_Not_Eat_Advisory_Area/FeatureServer'

const LAUNCH_SOURCE = {
  name: 'Maine GeoLibrary boat launches',
  href: LAUNCH_URL,
  note: 'Maine GeoLibrary public boat launches',
}
const HERITAGE_SOURCE = {
  name: 'MDIFW Heritage Fish Waters',
  href: `${HABITAT_URL}/13`,
  note: 'MDIFW Heritage Fish Waters (Maine Stream Habitat Viewer, layer 13)',
}
const COASTAL_SOURCE = {
  name: 'Maine coastal public access (Apr 2026)',
  href: COASTAL_URL,
  note: 'Maine coastal public access sites approved for online sharing (Apr 2026)',
}
const PFAS_SOURCE = {
  name: 'Maine PFAS Do Not Eat Advisory Area',
  href: PFAS_URL,
  note: 'Maine DEP PFAS Do Not Eat Advisory Area (GIS data last updated Nov 2025)',
}

export type MeDashboardRow = {
  id: string
  kind: Extract<
    FishingWaterType,
    'boat_launch' | 'wild_trout' | 'coastal_access' | 'fish_consumption_advisory'
  >
  name: string
  water: string | null
  county: string | null
  town: string | null
  lat: number
  lon: number
  description: string | null
  status: string | null
  species: string | null
  stockingInfo: string | null
  regsText: string | null
  accessType: string | null
  href: string | null
  sourceName: string
  sourceHref: string
  sourceNote: string
}

function text(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function num(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && value.trim()) {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function inMaine(lat: number, lon: number): boolean {
  return lat >= 42.9 && lat <= 47.5 && lon >= -71.1 && lon <= -66.8
}

function coastalHref(raw: unknown): string {
  const line = text(raw)
  const match = line?.match(/https?:\/\/[^\s|]+/i)
  if (match) return match[0].replace(/^http:\/\//i, 'https://')
  return ME_IFW_FISHING_URL
}

function launchPoint(
  props: Record<string, unknown>,
  geometry: GeoJSON.Geometry | null | undefined,
): { lat: number; lon: number } | null {
  const lat = num(props.Latitude)
  const lon = num(props.Longitude)
  if (lat != null && lon != null && inMaine(lat, lon)) return { lat, lon }
  const fromGeom = locationFromGeometry(geometry)
  if (!fromGeom || !inMaine(fromGeom.lat, fromGeom.lon)) return null
  return fromGeom
}

function heritageSpeciesCode(code: string | null): string | null {
  if (!code) return null
  const map: Record<string, string> = {
    BKT: 'Brook trout (heritage code BKT)',
    AAT: 'Arctic char (heritage code AAT)',
  }
  return map[code.toUpperCase()] ?? `Heritage species code ${code}`
}

export async function fetchMeDashboardRows(): Promise<MeDashboardRow[]> {
  const bbox = parseBackcountryBbox(ME_WATERS_DASHBOARD_BBOX)
  if (!bbox) return []
  const tuning = { zoom: 10, bbox }
  const rows: MeDashboardRow[] = []

  const [launches, heritage, coastal, pfas] = await Promise.all([
    queryArcgisGeoJson({
      serviceRoot: LAUNCH_URL,
      layerId: 1,
      where: '1=1',
      outFields: 'OBJECTID,FILE_NO,WATER_BODY,MCD,COUNTY,TYPERAMP,TIDE_COMBO,OWNSHIP,ADA,Latitude,Longitude',
      tuning,
      bbox,
      resultRecordCount: 2000,
    }),
    queryArcgisGeoJson({
      serviceRoot: HABITAT_URL,
      layerId: 13,
      where: '1=1',
      outFields: 'OBJECTID,Pond_Name,Heritage_Fish,Last_Year_Stocked',
      tuning,
      bbox,
      resultRecordCount: 1000,
    }),
    queryArcgisGeoJson({
      serviceRoot: COASTAL_URL,
      layerId: 74,
      where: '1=1',
      outFields: 'OBJECTID,NAME,TOWN,fishing_rec,hyperlinks',
      tuning,
      bbox,
      resultRecordCount: 2000,
    }),
    queryArcgisGeoJson({
      serviceRoot: PFAS_URL,
      layerId: 1,
      where: '1=1',
      outFields: 'OBJECTID,AreaName,AreaDescription,AreaSqMi',
      tuning,
      bbox,
      resultRecordCount: 20,
    }),
  ])

  for (const feature of launches) {
    const props = feature.properties ?? {}
    const objectId = text(props.FILE_NO) ?? text(props.OBJECTID) ?? '0'
    const water = text(props.WATER_BODY)
    const point = launchPoint(props, feature.geometry)
    if (!point) continue
    const detail = meLaunchDetail(props)
    rows.push({
      id: `mef-boat_launch-${objectId}`,
      kind: 'boat_launch',
      name: water ? `${water} boat launch` : 'Boat launch',
      water,
      county: text(props.COUNTY),
      town: text(props.MCD),
      lat: point.lat,
      lon: point.lon,
      description: detail || null,
      status: text(props.TIDE_COMBO) ?? text(props.TYPERAMP),
      species: null,
      stockingInfo: null,
      regsText: null,
      accessType: text(props.TYPERAMP),
      href: ME_IFW_FISHING_URL,
      sourceName: LAUNCH_SOURCE.name,
      sourceHref: LAUNCH_SOURCE.href,
      sourceNote: LAUNCH_SOURCE.note,
    })
  }

  for (const feature of heritage) {
    const props = feature.properties ?? {}
    const objectId = text(props.OBJECTID) ?? '0'
    const pond = text(props.Pond_Name)
    const point = locationFromGeometry(feature.geometry)
    if (!point || !inMaine(point.lat, point.lon)) continue
    const heritageCode = text(props.Heritage_Fish)
    const stocked = text(props.Last_Year_Stocked)
    rows.push({
      id: `mef-wild_trout-${objectId}`,
      kind: 'wild_trout',
      name: pond ?? 'Heritage Fish Water',
      water: pond,
      county: null,
      town: null,
      lat: point.lat,
      lon: point.lon,
      description: meHeritageDetail(props) || null,
      status: heritageCode ? `Heritage ${heritageCode}` : 'Maine Heritage Fish Water',
      species: heritageSpeciesCode(heritageCode),
      stockingInfo:
        stocked && !/^nrs$/i.test(stocked) ? `Last year stocked (MDIFW field): ${stocked}` : 'Not recently stocked (NRS)',
      regsText:
        'Heritage Fish Waters have special regulations. Check current Maine IFW fishing laws before fishing.',
      accessType: null,
      href: ME_IFW_FISHING_URL,
      sourceName: HERITAGE_SOURCE.name,
      sourceHref: HERITAGE_SOURCE.href,
      sourceNote: HERITAGE_SOURCE.note,
    })
  }

  for (const feature of coastal) {
    const props = feature.properties ?? {}
    const objectId = text(props.OBJECTID) ?? '0'
    const point = locationFromGeometry(feature.geometry)
    if (!point || !inMaine(point.lat, point.lon)) continue
    const town = text(props.TOWN)
    const fishing = text(props.fishing_rec)
    rows.push({
      id: `mef-coastal_access-${objectId}`,
      kind: 'coastal_access',
      name: nameFromFields(props, ['NAME'], 'Coastal access'),
      water: town ? `${town}, ME` : null,
      county: null,
      town,
      lat: point.lat,
      lon: point.lon,
      description: meCoastalDetail(props) || null,
      status: fishing ? 'Fishing listed on site' : 'Coastal public access',
      species: null,
      stockingInfo: null,
      regsText: 'Saltwater regulations apply. Check current Maine and federal rules.',
      accessType: fishing ? 'Fishing access' : 'Public shoreline access',
      href: coastalHref(props.hyperlinks),
      sourceName: COASTAL_SOURCE.name,
      sourceHref: COASTAL_SOURCE.href,
      sourceNote: COASTAL_SOURCE.note,
    })
  }

  for (const feature of pfas) {
    const props = feature.properties ?? {}
    const objectId = text(props.OBJECTID) ?? '0'
    const point = locationFromGeometry(feature.geometry)
    if (!point || !inMaine(point.lat, point.lon)) continue
    const sqMi = num(props.AreaSqMi)
    rows.push({
      id: `mef-fish_consumption_advisory-${objectId}`,
      kind: 'fish_consumption_advisory',
      name: nameFromFields(props, ['AreaName'], 'PFAS fish advisory'),
      water: sqMi != null ? `About ${sqMi.toFixed(1)} sq mi` : null,
      county: null,
      town: null,
      lat: point.lat,
      lon: point.lon,
      description: mePfasAdvisoryDetail(props) || null,
      status: 'Do not eat fish from this area',
      species: null,
      stockingInfo: null,
      regsText: text(props.AreaDescription),
      accessType: null,
      href: ME_CONSUMPTION_ADVISORY_URL,
      sourceName: PFAS_SOURCE.name,
      sourceHref: PFAS_SOURCE.href,
      sourceNote: PFAS_SOURCE.note,
    })
  }

  return rows
}

export const loadMeDashboardRows = unstable_cache(fetchMeDashboardRows, ['me-waters-dashboard-v1'], {
  revalidate: 86_400,
})