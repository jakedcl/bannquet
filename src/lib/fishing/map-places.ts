import { easternMonthDay, loadDailyMedians } from '@/lib/fishing/daily-stats'
import { withVerdicts } from '@/lib/fishing/flow-verdict'
import { assembleFreshwaterRows, type FreshwaterRow, type MapFreshwaterKind } from '@/lib/fishing/freshwater-rows'
import { loadFishingLakes } from '@/lib/fishing/lakes'
import { loadParkingAreas, type ParkingArea } from '@/lib/fishing/pfr'
import type { GaugeView } from '@/lib/fishing/readings'
import { loadActualStocking, loadMaineStocking } from '@/lib/fishing/stocking'
import { loadMountainGauges } from '@/lib/fishing/usgs'

export type FishingMapPlace = Pick<FreshwaterRow, 'id' | 'kind' | 'name' | 'status' | 'href' | 'external' | 'site'> & {
  lat: number
  lng: number
  /** River gauges only: the USGS discharge reading as text ("1,240 cfs"), and when it was taken. Null when there is none. */
  flow?: string | null
  flowAt?: string | null
}

export type FishingMapLayerData = {
  places: FishingMapPlace[]
  parking: ParkingArea[]
}

function hasPoint(row: FreshwaterRow): row is FreshwaterRow & { lat: number; lon: number } {
  return row.lat != null && row.lon != null
}

async function readOrNull<T>(work: Promise<T>): Promise<T | null> {
  try {
    return await work
  } catch (error) {
    console.error('Fishing map data did not load', error)
    return null
  }
}

/** Rivers, lakes, stocking, and NY angler parking for the /map Fishing basemap. */
export async function loadFishingMapLayerData(): Promise<FishingMapLayerData> {
  const now = Date.now()
  const rawGauges = (await readOrNull(loadMountainGauges())) ?? []
  let gauges: GaugeView[] = rawGauges
  if (rawGauges.length > 0) {
    try {
      const { month, day } = easternMonthDay(now)
      const medians = await loadDailyMedians(
        rawGauges.map((gauge) => gauge.site),
        month,
        day,
      )
      gauges = withVerdicts(rawGauges, medians)
    } catch (error) {
      console.error('USGS daily medians did not load for fishing map', error)
    }
  }

  const lakes = (await readOrNull(loadFishingLakes())) ?? []
  const nyStock = await readOrNull(loadActualStocking())
  const maine = await readOrNull(loadMaineStocking())

  let parking: ParkingArea[] = []
  try {
    parking = (await loadParkingAreas()).areas
  } catch (error) {
    console.error('NY angler parking did not load for fishing map', error)
  }

  const { rows } = assembleFreshwaterRows('all', 'all', {
    gauges,
    lakes,
    nyStocking: nyStock?.rows ?? [],
    meStocking: maine?.rows ?? [],
    nyDec: [],
    njWaters: [],
    meDashboard: [],
    nhWaters: [],
    ctDeep: [],
    ma: [],
    paPfbc: [],
    riDem: [],
    parking,
    vt: [],
    stockingYear: nyStock?.year ?? null,
  })

  const flowAtBySite = new Map(gauges.map((gauge) => [gauge.site, gauge.flowAt ?? gauge.updatedAt]))
  const places = rows.filter(hasPoint).map((row) => ({
    id: row.id,
    kind: row.kind,
    name: row.name,
    status: row.status,
    href: row.href,
    external: row.external,
    site: row.site,
    lat: row.lat,
    lng: row.lon,
    ...(row.kind === 'River' && row.flowState === 'value' && row.flow
      ? { flow: row.flow, flowAt: (row.site ? flowAtBySite.get(row.site) : null) ?? null }
      : {}),
  }))

  return { places, parking }
}

export type FreshwaterKind = MapFreshwaterKind