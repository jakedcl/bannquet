/**
 * Curated USGS river gauges for the freshwater board and `/places` directory.
 *
 * Site numbers were checked against the USGS Water Data API before listing. Names
 * and coordinates load from USGS at request time.
 */
export const FISHING_REGIONS = [
  'Catskills',
  'Adirondacks',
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

export const MOUNTAIN_GAUGES: CuratedGauge[] = [
  { site: '01362200', region: 'Catskills' },
  { site: '01362500', region: 'Catskills' },
  { site: '01435000', region: 'Catskills' },
  { site: '01417500', region: 'Catskills' },
  { site: '01425000', region: 'Catskills' },
  { site: '01426500', region: 'Catskills' },
  { site: '04275000', region: 'Adirondacks' },
  { site: '01312000', region: 'Adirondacks' },
  { site: '01315500', region: 'Adirondacks' },
  { site: '01144000', region: 'Greens' },
  { site: '04288000', region: 'Greens' },
  { site: '04292000', region: 'Greens' },
  { site: '04294000', region: 'Greens' },
  { site: '010642505', region: 'Whites' },
  { site: '01129200', region: 'Whites' },
  { site: '01129500', region: 'Whites' },
  { site: '01157000', region: 'Whites' },
  { site: '01074520', region: 'Whites' },
  { site: '01075000', region: 'Whites' },
  { site: '01137500', region: 'Whites' },
  { site: '01054200', region: 'Maine' },
  { site: '01029100', region: 'Maine' },
  { site: '01055000', region: 'Maine' },
  { site: '01057000', region: 'Maine' },
  { site: '01117500', region: 'Rhode Island' },
  { site: '01106000', region: 'Rhode Island' },
  { site: '01445500', region: 'New Jersey' },
  { site: '01457000', region: 'New Jersey' },
  { site: '01443500', region: 'New Jersey' },
  { site: '01440000', region: 'New Jersey' },
  { site: '01387500', region: 'New Jersey' },
  { site: '01442500', region: 'Pennsylvania' },
  { site: '01431500', region: 'Pennsylvania' },
  { site: '01447500', region: 'Pennsylvania' },
  { site: '01539000', region: 'Pennsylvania' },
  { site: '01199000', region: 'Connecticut' },
  { site: '01188090', region: 'Connecticut' },
  { site: '01193500', region: 'Connecticut' },
  { site: '01168500', region: 'Massachusetts' },
  { site: '01181000', region: 'Massachusetts' },
  { site: '01175500', region: 'Massachusetts' },
]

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