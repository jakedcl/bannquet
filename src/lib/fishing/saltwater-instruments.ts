import type { CoopsLiveProduct } from '@/lib/fishing/coops-tide-catalog'

/**
 * What a NOAA CO-OPS "tide station" really is. Most are prediction points: NOAA calculates tide times
 * and heights there (moon, sun, harbor shape, past measurements) with no instrument in the water.
 */
export type StationInstrumentKind = 'live_gauge' | 'live_sensors' | 'prediction_only'

const PRODUCT_LABEL: Record<CoopsLiveProduct, string> = {
  water_level: 'water level',
  meteorological: 'wind, air temperature and pressure',
  water_temperature: 'water temperature',
}

export function instrumentKind(live: readonly CoopsLiveProduct[] | undefined): StationInstrumentKind {
  if (!live || live.length === 0) return 'prediction_only'
  return live.includes('water_level') ? 'live_gauge' : 'live_sensors'
}

/** Short subtitle for the station page and a short tag for the stations table. */
export function instrumentSubtitle(kind: StationInstrumentKind): string {
  if (kind === 'live_gauge') return 'NOAA live gauge'
  if (kind === 'live_sensors') return 'NOAA live sensors (no water-level gauge)'
  return 'NOAA tide prediction point'
}

export function instrumentTag(kind: StationInstrumentKind): string {
  if (kind === 'live_gauge') return 'Live gauge'
  if (kind === 'live_sensors') return 'Live sensors'
  return 'Prediction only'
}

export function liveProductsText(live: readonly CoopsLiveProduct[] | undefined): string {
  return (live ?? []).map((product) => PRODUCT_LABEL[product]).join('; ')
}

/** Plain-English statement shown on a station page. */
export function instrumentStatement(live: readonly CoopsLiveProduct[] | undefined): string {
  const kind = instrumentKind(live)
  if (kind === 'prediction_only') {
    return 'Prediction only: NOAA lists no live instrument here. Tide times and heights are NOAA predictions, calculated from the moon and sun and past measurements. Storms can push the real water level off them.'
  }
  const measured = liveProductsText(live)
  if (kind === 'live_gauge') {
    return `Live gauge: NOAA lists live ${measured} here. The tide times and heights below are still NOAA predictions; the measured water level is a separate reading.`
  }
  return `No water-level gauge here. NOAA lists live ${measured}. The tide times and heights below are NOAA predictions.`
}
