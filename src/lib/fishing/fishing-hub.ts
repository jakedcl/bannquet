import { easternDate, formatEasternTime } from '@/lib/fishing/clock'
import { withVerdicts } from '@/lib/fishing/flow-verdict'
import type { WaterReading, WindReading } from '@/lib/fishing/marine'
import { plainWaterName, type GaugeView } from '@/lib/fishing/readings'
import type { ActualStocking } from '@/lib/fishing/stocking'
import type { TideExtreme } from '@/lib/fishing/tides'

/** Secondary line for NOAA sensor readings that may come from a nearby station. */
export function sensorReadingDetail(reading: WaterReading | WindReading | null): string | null {
  if (!reading) return null
  if (reading.milesAway != null && reading.milesAway > 0) {
    return `From ${reading.stationName}, about ${reading.milesAway} mi away`
  }
  if (reading.stationName) return `At ${reading.stationName}`
  return null
}

export type HubRiverRow = {
  site: string
  name: string
  detail: string
}

export type HubTideRow = {
  id: string
  label: string
  time: string
}

export type HubStockingRow = {
  id: string
  waterbody: string
  when: string
  species: string | null
}

/** Highs and lows at the default tide station for the current Eastern calendar day. */
export function tideExtremesToday(extremes: TideExtreme[], now: number): HubTideRow[] {
  const day = easternDate(now)
  return extremes
    .filter((extreme) => easternDate(extreme.time) === day)
    .map((extreme) => ({
      id: `${extreme.time}-${extreme.kind}`,
      label: `${extreme.kind === 'H' ? 'High' : 'Low'} ${extreme.feet.toFixed(1)} ft`,
      time: formatEasternTime(extreme.time),
    }))
}

/** A small set of rivers with live flow, preferring those with a verdict line. */
export function hubRiverRows(gauges: GaugeView[], medians: Record<string, number>, limit = 6): HubRiverRow[] {
  const rated = withVerdicts(gauges, medians).filter((gauge) => gauge.flowState === 'value' && gauge.flow)
  const withVerdict = rated.filter((gauge) => gauge.verdict)
  const pool = withVerdict.length >= limit ? withVerdict : rated
  return pool.slice(0, limit).map((gauge) => ({
    site: gauge.site,
    name: plainWaterName(gauge.name),
    detail: gauge.verdict ?? `${gauge.flow} cfs`,
  }))
}

/**
 * Recent NY actual-stocking rows for the hub. The upstream list is county-ordered;
 * walk from the end and keep one row per waterbody name.
 */
export function stockingHeadlines(rows: ActualStocking[], limit = 6): HubStockingRow[] {
  const seen = new Set<string>()
  const picked: HubStockingRow[] = []
  for (let index = rows.length - 1; index >= 0 && picked.length < limit; index -= 1) {
    const row = rows[index]
    const key = row.waterbody.trim().toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    picked.push({
      id: row.id,
      waterbody: row.waterbody,
      when: row.when,
      species: row.species,
    })
  }
  return picked
}