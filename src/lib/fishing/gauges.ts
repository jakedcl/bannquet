/**
 * Curated USGS river gauges for the freshwater board and `/places` directory.
 *
 * Site numbers were checked against the USGS Water Data API before listing. Names
 * and coordinates load from USGS at request time.
 */
export const FISHING_REGIONS = [
  'Catskills',
  'Adirondacks',
  'New York',
  'Greens',
  'Whites',
  'Maine',
  'Rhode Island',
  'New Jersey',
  'Pennsylvania',
  'Connecticut',
  'Massachusetts',
] as const

export type FishingRegion = (typeof FISHING_REGIONS)[number]

export type CuratedGauge = {
  site: string
  region: FishingRegion
}

import { RIVER_GAUGE_CATALOG } from './river-gauge-catalog'

export const MOUNTAIN_GAUGES: CuratedGauge[] = [...RIVER_GAUGE_CATALOG]

const MOUNTAIN_GAUGE_SITES = new Set(MOUNTAIN_GAUGES.map((gauge) => gauge.site));

export function isCuratedGaugeSite(site: string): boolean {
  return MOUNTAIN_GAUGE_SITES.has(site);
}

/** Whether this USGS site is on the curated freshwater list (for directory links). */
export function mountainGaugePageHref(site: string | undefined | null): string | null {
  const id = (site ?? '').trim();
  if (!/^\d+$/.test(id) || !MOUNTAIN_GAUGE_SITES.has(id)) return null;
  return `/fishing/${id}`;
}

export const MOUNTAIN_NY_COUNTIES = [
  'Delaware',
  'Greene',
  'Sullivan',
  'Ulster',
  'Schoharie',
  'Otsego',
  'Essex',
  'Franklin',
  'Hamilton',
  'Herkimer',
  'Warren',
  'Clinton',
  'Lewis',
  'St Lawrence',
] as const