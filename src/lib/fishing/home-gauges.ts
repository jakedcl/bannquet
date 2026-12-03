import type { FishingRegion } from '@/lib/fishing/gauges'
import { plainWaterName, type GaugeView } from '@/lib/fishing/readings'

/** The home Fishing panel shows one mountain river per region, in this order. */
export const HOME_GAUGE_REGIONS: FishingRegion[] = ['Catskills', 'Adirondacks', 'Greens', 'Whites', 'Maine']

export type HomeGauge = {
  site: string
  /** The USGS station name, in plain case (nothing shortened). */
  name: string
  region: FishingRegion
  /** Discharge as USGS reported it, cubic feet per second. */
  flow: string
  /** Time of the discharge reading. */
  at: string | null
  temp: string | null
  height: string | null
}

/**
 * Up to `limit` gauges with a current discharge reading, the first of each
 * mountain region (gauges come sorted by region, then name). Values are USGS's.
 */
export function pickHomeGauges(gauges: GaugeView[], limit = 4): HomeGauge[] {
  const picked: HomeGauge[] = []
  for (const region of HOME_GAUGE_REGIONS) {
    if (picked.length >= limit) break
    const gauge = gauges.find((row) => row.region === region && row.flowState === 'value' && row.flow)
    if (!gauge?.flow) continue
    picked.push({
      site: gauge.site,
      name: plainWaterName(gauge.name),
      region,
      flow: gauge.flow,
      at: gauge.flowAt ?? gauge.updatedAt,
      temp: gauge.tempState === 'value' ? gauge.temp : null,
      height: gauge.heightState === 'value' ? gauge.height : null,
    })
  }
  return picked
}

/** "1230" -> "1,230"; anything that is not a plain number stays as sent. */
export function groupedFlow(flow: string): string {
  if (!/^\d+(\.\d+)?$/.test(flow)) return flow
  const [whole, fraction] = flow.split('.')
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  return fraction ? `${grouped}.${fraction}` : grouped
}
