import type { CuratedGauge } from '@/lib/fishing/gauges';
import type { FishingRegion } from '@/lib/fishing/gauges';

/**
 * Unified USGS river gauges for the freshwater board, `/weather/stations` Rivers tab, map pins, and nearest-station links.
 * Union of the curated fishing list and `config/maps/water-stations.geojson` river pins (one id each).
 */
export const RIVER_GAUGE_CATALOG: readonly CuratedGauge[] = [
  { site: '01029100', region: 'Maine' },
  { site: '01042500', region: 'Maine' },
  { site: '01046500', region: 'Maine' },
  { site: '01054200', region: 'Maine' },
  { site: '01055000', region: 'Maine' },
  { site: '01057000', region: 'Maine' },
  { site: '010642505', region: 'Whites' },
  { site: '01074520', region: 'Whites' },
  { site: '01075000', region: 'Whites' },
  { site: '01106000', region: 'Rhode Island' },
  { site: '01117500', region: 'Rhode Island' },
  { site: '01129200', region: 'Whites' },
  { site: '01129500', region: 'Whites' },
  { site: '01135100', region: 'Whites' },
  { site: '01137500', region: 'Whites' },
  { site: '01144000', region: 'Greens' },
  { site: '01157000', region: 'Whites' },
  { site: '01168500', region: 'Massachusetts' },
  { site: '01175500', region: 'Massachusetts' },
  { site: '01181000', region: 'Massachusetts' },
  { site: '01188090', region: 'Connecticut' },
  { site: '01193500', region: 'Connecticut' },
  { site: '01199000', region: 'Connecticut' },
  { site: '01312000', region: 'Adirondacks' },
  { site: '01315500', region: 'Adirondacks' },
  { site: '01329000', region: 'Greens' },
  { site: '01329490', region: 'New York' },
  { site: '01350000', region: 'Catskills' },
  { site: '0136219503', region: 'Catskills' },
  { site: '013621955', region: 'Catskills' },
  { site: '01362200', region: 'Catskills' },
  { site: '01362370', region: 'Catskills' },
  { site: '01362500', region: 'Catskills' },
  { site: '01363556', region: 'Catskills' },
  { site: '01387500', region: 'New Jersey' },
  { site: '01417500', region: 'Catskills' },
  { site: '01419500', region: 'Catskills' },
  { site: '01420500', region: 'Catskills' },
  { site: '01421500', region: 'Catskills' },
  { site: '01423000', region: 'Catskills' },
  { site: '01425000', region: 'Catskills' },
  { site: '01426500', region: 'Catskills' },
  { site: '01427000', region: 'Catskills' },
  { site: '01431500', region: 'Pennsylvania' },
  { site: '0143400680', region: 'Catskills' },
  { site: '01434021', region: 'Catskills' },
  { site: '01434025', region: 'Catskills' },
  { site: '01434498', region: 'Catskills' },
  { site: '01435000', region: 'Catskills' },
  { site: '01440000', region: 'New Jersey' },
  { site: '01442500', region: 'Pennsylvania' },
  { site: '01443500', region: 'New Jersey' },
  { site: '01445500', region: 'New Jersey' },
  { site: '01447500', region: 'Pennsylvania' },
  { site: '01457000', region: 'New Jersey' },
  { site: '01539000', region: 'Pennsylvania' },
  { site: '04250200', region: 'New York' },
  { site: '04253296', region: 'Adirondacks' },
  { site: '04274185', region: 'Adirondacks' },
  { site: '04275000', region: 'Adirondacks' },
  { site: '04275500', region: 'Adirondacks' },
  { site: '04288000', region: 'Greens' },
  { site: '04292000', region: 'Greens' },
  { site: '04294000', region: 'Greens' },
] as const satisfies readonly CuratedGauge[];

export function riverGaugeCatalogCount(): number {
  return RIVER_GAUGE_CATALOG.length;
}

export function regionForRiverGaugeSite(site: string): FishingRegion | null {
  return RIVER_GAUGE_CATALOG.find((row) => row.site === site)?.region ?? null;
}