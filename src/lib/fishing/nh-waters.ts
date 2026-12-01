import { unstable_cache } from 'next/cache'
import { nameFromFields, queryArcgisGeoJson } from '@/lib/backcountry/arcgis-geojson'
import { parseBackcountryBbox } from '@/lib/backcountry/parse-bbox'
import { STATE_VIEW_BOUNDS } from '@/lib/backcountry/state-bbox'
import { NH_GRANIT_INFO_URL, NH_GRANIT_URL } from '@/lib/backcountry/sources'
import {
  nhAccessDetail,
  nhAccessKind,
  nhLakeDepthNote,
  nhLakeSpeciesDisplay,
  nhLakeClass,
  nhStockedLakeInfo,
  nhStockedStreamInfo,
  nhKidsPondInfo,
} from '@/lib/fishing/fishing-detail'
import { locationFromGeometry } from '@/lib/fishing/fishing-waters-geometry'
import { dedupeNhAccess } from '@/lib/fishing/nh-fishing'
import type { FishingGisProperties } from '@/lib/fishing/fishing-gis-types'
import type { FishingWaterType } from '@/lib/fishing/fishing-waters'

const NH_FG_ROOT = 'https://services8.arcgis.com/hg1B9Egwk1I5p300/arcgis/rest/services'
export const NH_FG_INFO = 'https://www.wildlife.nh.gov/fishing'
const NH_FG_ACCESS = `${NH_FG_ROOT}/nh_access_sites/FeatureServer`
const NH_FG_LAKE_GUIDE = `${NH_FG_ROOT}/NH_Freshwater_Fishing_Guide/FeatureServer`
const NH_FG_STOCKING = `${NH_FG_ROOT}/FishStocking_view/FeatureServer`
const NH_REGS_URL = 'https://www.wildlife.nh.gov/fishing-new-hampshire/fishing-licenses-laws-rules'

const GRANIT_ACCESS_WHERE = "prim_use IN ('Boat','Cartop') OR dock IN ('Y','y')"

export const NH_WATERS_DASHBOARD_BBOX = STATE_VIEW_BOUNDS.NH.join(',')
const LAKE_GUIDE_CAP = 1200
const ACCESS_CAP = 2000

const NH_LAKE_SOURCE = {
  name: 'NH Fish & Game Freshwater Fishing Guide',
  href: NH_FG_INFO,
}
const NH_ACCESS_FG_SOURCE = {
  name: 'NH Fish & Game access sites',
  href: NH_FG_INFO,
}
const NH_ACCESS_GRANIT_SOURCE = {
  name: 'NH GRANIT recreation access',
  href: NH_GRANIT_INFO_URL,
}
const NH_STOCKING_SOURCE = {
  name: 'NH Fish & Game stocking GIS',
  href: `${NH_FG_INFO}/stocking-report`,
}

export type NhDashboardRow = {
  id: string
  kind: Extract<FishingWaterType, 'lake' | 'stocking' | 'boat_launch' | 'fishing_access'>
  name: string
  water: string | null
  county: string | null
  town: string | null
  lat: number
  lon: number
  description: string | null
  accessType: string | null
  acres: string | null
  species: string | null
  launch: string | null
  note: string | null
  stockingInfo: string | null
  regsText: string | null
  status: string | null
  sourceName: string
  sourceHref: string
  href: string | null
  when: string | null
  number: string | null
}

function text(value: unknown): string | null {
  if (typeof value === 'number' && Number.isFinite(value)) return String(value)
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function formatAcres(value: unknown): string | null {
  if (typeof value !== 'number' || !(value > 0)) return null
  const rounded = Math.max(1, Math.round(value))
  return `${rounded.toLocaleString('en-US')}`
}

type NhAccessFeature = GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>

function toAccessFeatures(
  raw: Awaited<ReturnType<typeof queryArcgisGeoJson>>,
  prefix: 'nhf' | 'nhg',
  granit: boolean,
): NhAccessFeature[] {
  return raw.flatMap((feature) => {
    if (feature.geometry?.type !== 'Point') return []
    const props = feature.properties ?? {}
    const objectId = String(props.OBJECTID ?? props.objectid ?? '')
    const water = text(props.WATER_BODY ?? props.water_body) ?? undefined
    const name = granit
      ? nameFromFields(props, ['facility', 'water_body', 'town'], 'Access site')
      : nameFromFields(props, ['FACILITY', 'WATER_BODY', 'TOWN'], 'Access site')
  const kind = nhAccessKind(props)
    return [{
      type: 'Feature' as const,
      id: `${prefix}-${kind}-${objectId}`,
      geometry: feature.geometry,
      properties: {
        kind,
        name,
        source: 'nh',
        state: 'NH',
        href: granit ? NH_GRANIT_INFO_URL : NH_FG_INFO,
        objectId,
        ...(water ? { water } : {}),
      },
    }]
  })
}

async function fetchNhDashboardRows(): Promise<NhDashboardRow[]> {
  const bbox = parseBackcountryBbox(NH_WATERS_DASHBOARD_BBOX)
  if (!bbox) return []
  const tuning = { zoom: 10, bbox }
  const rows: NhDashboardRow[] = []

  const [lakeGuide, fgAccessRaw, granitRaw, stockedStreams, stockedLakes, kidsPonds] = await Promise.all([
    queryArcgisGeoJson({
      serviceRoot: NH_FG_LAKE_GUIDE,
      layerId: 0,
      where: "FISHERY IN ('Coldwater','Warmwater','Cold/Warm')",
      outFields: 'OBJECTID,WB_NAME,ALT_NAME,TOWN,COUNTY,FISHERY,ACCESS,NOTES1,ACRES,DEPTHAVG,DEPTHMAX,SPECIES,DIRECTNS,BATHYMAP,CONTACT',
      tuning,
      bbox,
      resultRecordCount: LAKE_GUIDE_CAP,
    }),
    queryArcgisGeoJson({
      serviceRoot: NH_FG_ACCESS,
      layerId: 0,
      where: '1=1',
      outFields: 'OBJECTID,FACILITY,WATER_BODY,TOWN,COUNTY,ACCESS_TYP,RAMP,DOCK',
      tuning,
      bbox,
      resultRecordCount: ACCESS_CAP,
    }),
    queryArcgisGeoJson({
      serviceRoot: NH_GRANIT_URL,
      layerId: 0,
      where: GRANIT_ACCESS_WHERE,
      outFields: 'objectid,facility,water_body,town,county,prim_use,dock,ramp',
      tuning,
      bbox,
      resultRecordCount: ACCESS_CAP,
    }),
    queryArcgisGeoJson({
      serviceRoot: NH_FG_STOCKING,
      layerId: 2,
      where: '1=1',
      outFields: 'OBJECTID,GNIS_Name,BOW_TOWN,STOCKED,BT_SUM',
      tuning,
      bbox,
      resultRecordCount: 2000,
    }),
    queryArcgisGeoJson({
      serviceRoot: NH_FG_STOCKING,
      layerId: 3,
      where: '1=1',
      outFields: 'OBJECTID,GNIS_Name,BOW_TOWN,NHFISHNOTE,STOCKED',
      tuning,
      bbox,
      resultRecordCount: 2000,
    }),
    queryArcgisGeoJson({
      serviceRoot: NH_FG_STOCKING,
      layerId: 1,
      where: '1=1',
      outFields: 'OBJECTID,BOW,Town,Comment',
      tuning,
      bbox,
      resultRecordCount: 500,
    }),
  ])

  for (const feature of lakeGuide) {
    const props = feature.properties ?? {}
    if (!nhLakeClass(props)) continue
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.OBJECTID) ?? '0'
    const cls = nhLakeClass(props)!
    const depthNote = nhLakeDepthNote(props)
    const species = nhLakeSpeciesDisplay(props)
    const directions = text(props.DIRECTNS)
    const contact = text(props.CONTACT)
    const bathy = text(props.BATHYMAP)
    const notes = text(props.NOTES1)
    rows.push({
      id: `nh-lake-${objectId}`,
      kind: 'lake',
      name: nameFromFields(props, ['WB_NAME', 'ALT_NAME'], 'Lake or pond'),
      water: text(props.WB_NAME),
      county: text(props.COUNTY),
      town: text(props.TOWN),
      lat: point.lat,
      lon: point.lon,
      description: directions,
      accessType: text(props.ACCESS),
      acres: formatAcres(props.ACRES),
      species,
      launch: text(props.ACCESS),
      note: [depthNote, contact, bathy ? `Bathymetry map: ${bathy}` : null].filter(Boolean).join(' · ') || null,
      stockingInfo: null,
      regsText: notes,
      status: cls.label,
      sourceName: NH_LAKE_SOURCE.name,
      sourceHref: NH_LAKE_SOURCE.href,
      href: bathy?.startsWith('http') ? bathy : null,
      when: null,
      number: null,
    })
  }

  const fgFeatures = toAccessFeatures(fgAccessRaw, 'nhf', false)
  const granitFeatures = toAccessFeatures(granitRaw, 'nhg', true)
  const fgById = new Map(fgAccessRaw.map((feature) => [String(feature.properties?.OBJECTID ?? ''), feature.properties ?? {}]))
  const granitById = new Map(granitRaw.map((feature) => [String(feature.properties?.objectid ?? ''), feature.properties ?? {}]))

  for (const feature of dedupeNhAccess(fgFeatures, granitFeatures)) {
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const granit = feature.id?.toString().startsWith('nhg-') ?? false
    const props = granit
      ? granitById.get(feature.properties.objectId) ?? {}
      : fgById.get(feature.properties.objectId) ?? {}
    const kind = feature.properties.kind === 'boat_launch' ? 'boat_launch' : 'fishing_access'
    rows.push({
      id: String(feature.id ?? `nh-access-${feature.properties.objectId}`),
      kind,
      name: feature.properties.name,
      water: feature.properties.water ?? null,
      county: text(props.COUNTY ?? props.county),
      town: text(props.TOWN ?? props.town),
      lat: point.lat,
      lon: point.lon,
      description: nhAccessDetail(props),
      accessType: text(props.ACCESS_TYP ?? props.prim_use),
      acres: null,
      species: null,
      launch: kind === 'boat_launch' ? 'Boat ramp' : text(props.ACCESS_TYP ?? props.prim_use),
      note: null,
      stockingInfo: null,
      regsText: null,
      status: text(props.ACCESS_TYP ?? props.prim_use ?? props.RAMP ?? props.ramp),
      sourceName: granit ? NH_ACCESS_GRANIT_SOURCE.name : NH_ACCESS_FG_SOURCE.name,
      sourceHref: granit ? NH_ACCESS_GRANIT_SOURCE.href : NH_ACCESS_FG_SOURCE.href,
      href: NH_REGS_URL,
      when: null,
      number: null,
    })
  }

  for (const feature of stockedStreams) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.OBJECTID) ?? '0'
    const stockingInfo = nhStockedStreamInfo(props)
    rows.push({
      id: `nh-stock-stream-${objectId}`,
      kind: 'stocking',
      name: nameFromFields(props, ['GNIS_Name', 'BOW_TOWN'], 'Stocked stream'),
      water: text(props.GNIS_Name),
      county: null,
      town: text(props.BOW_TOWN),
      lat: point.lat,
      lon: point.lon,
      description: stockingInfo,
      accessType: null,
      acres: null,
      species: text(props.STOCKED),
      launch: null,
      note: text(props.BT_SUM) ? `Brown trout index: ${text(props.BT_SUM)}` : null,
      stockingInfo,
      regsText: null,
      status: text(props.STOCKED),
      sourceName: NH_STOCKING_SOURCE.name,
      sourceHref: NH_STOCKING_SOURCE.href,
      href: NH_REGS_URL,
      when: null,
      number: null,
    })
  }

  for (const feature of stockedLakes) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.OBJECTID) ?? '0'
    const stockingInfo = nhStockedLakeInfo(props)
    rows.push({
      id: `nh-stock-lake-${objectId}`,
      kind: 'stocking',
      name: nameFromFields(props, ['GNIS_Name', 'BOW_TOWN'], 'Stocked lake'),
      water: text(props.GNIS_Name),
      county: null,
      town: text(props.BOW_TOWN),
      lat: point.lat,
      lon: point.lon,
      description: stockingInfo,
      accessType: null,
      acres: null,
      species: text(props.STOCKED),
      launch: null,
      note: text(props.NHFISHNOTE),
      stockingInfo,
      regsText: text(props.NHFISHNOTE),
      status: text(props.STOCKED),
      sourceName: NH_STOCKING_SOURCE.name,
      sourceHref: NH_STOCKING_SOURCE.href,
      href: NH_REGS_URL,
      when: null,
      number: null,
    })
  }

  for (const feature of kidsPonds) {
    const props = feature.properties ?? {}
    const point = locationFromGeometry(feature.geometry)
    if (!point) continue
    const objectId = text(props.OBJECTID) ?? '0'
    const stockingInfo = nhKidsPondInfo(props)
    rows.push({
      id: `nh-kids-${objectId}`,
      kind: 'stocking',
      name: nameFromFields(props, ['BOW', 'Town'], 'Kids fishing pond'),
      water: text(props.BOW),
      county: null,
      town: text(props.Town),
      lat: point.lat,
      lon: point.lon,
      description: stockingInfo,
      accessType: null,
      acres: null,
      species: null,
      launch: null,
      note: text(props.Comment),
      stockingInfo,
      regsText: null,
      status: 'Kids pond',
      sourceName: NH_STOCKING_SOURCE.name,
      sourceHref: NH_STOCKING_SOURCE.href,
      href: NH_REGS_URL,
      when: null,
      number: null,
    })
  }

  return rows
}

export const loadNhDashboardRows = unstable_cache(fetchNhDashboardRows, ['nh-waters-dashboard-v1'], {
  revalidate: 3600,
})