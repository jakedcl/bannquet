import { WATER_STATIONS_GEOJSON } from '@/lib/maps/generated/water-stations-geojson';
import { plainWaterName } from '@/lib/fishing/readings';
import type { CuratedGauge, FishingRegion } from '@/lib/fishing/gauges';
import { MOUNTAIN_GAUGES } from '@/lib/fishing/gauges';

export type FreshwaterCuratedPlace = {
  site: string;
  slug: string;
  /** Angler-friendly short name for POI lists and the home place selector. */
  label: string;
  region: FishingRegion;
};

/**
 * Curated freshwater fishing places bound to real USGS gauges on {@link MOUNTAIN_GAUGES}.
 * Slugs are stable POI keys; gauge pages stay at `/fishing/<site>`.
 */
export const CURATED_FRESHWATER_PLACES: readonly FreshwaterCuratedPlace[] = [
  { site: '01029100', slug: 'east-branch-penobscot', label: 'East Branch Penobscot', region: 'Maine' },
  { site: '01054200', slug: 'wild-river', label: 'Wild River', region: 'Maine' },
  { site: '01055000', slug: 'swift-river-maine', label: 'Swift River', region: 'Maine' },
  { site: '01057000', slug: 'little-androscoggin', label: 'Little Androscoggin River', region: 'Maine' },
  { site: '010642505', slug: 'saco-river-bartlett', label: 'Saco River', region: 'Whites' },
  { site: '01074520', slug: 'east-branch-pemi', label: 'East Branch Pemigewasset', region: 'Whites' },
  { site: '01075000', slug: 'pemigewasset-river', label: 'Pemigewasset River', region: 'Whites' },
  { site: '01106000', slug: 'adamsville-brook', label: 'Adamsville Brook', region: 'Rhode Island' },
  { site: '01117500', slug: 'pawcatuck-river', label: 'Pawcatuck River', region: 'Rhode Island' },
  { site: '01129200', slug: 'connecticut-river-pittsburg', label: 'Connecticut River (Pittsburg)', region: 'Whites' },
  { site: '01129500', slug: 'connecticut-river-stratford', label: 'Connecticut River (Stratford)', region: 'Whites' },
  { site: '01135100', slug: 'pope-brook', label: 'Pope Brook', region: 'Whites' },
  { site: '01137500', slug: 'ammonoosuc-river', label: 'Ammonoosuc River', region: 'Whites' },
  { site: '01144000', slug: 'white-river', label: 'White River', region: 'Greens' },
  { site: '01157000', slug: 'ashuelot-river', label: 'Ashuelot River', region: 'Whites' },
  { site: '01168500', slug: 'deerfield-river', label: 'Deerfield River', region: 'Massachusetts' },
  { site: '01175500', slug: 'swift-river-massachusetts', label: 'Swift River', region: 'Massachusetts' },
  { site: '01181000', slug: 'westfield-river', label: 'West Branch Westfield River', region: 'Massachusetts' },
  { site: '01188090', slug: 'farmington-river', label: 'Farmington River', region: 'Connecticut' },
  { site: '01193500', slug: 'salmon-river-ct', label: 'Salmon River', region: 'Connecticut' },
  { site: '01199000', slug: 'housatonic-river', label: 'Housatonic River', region: 'Connecticut' },
  { site: '01312000', slug: 'hudson-river-newcomb', label: 'Hudson River (Newcomb)', region: 'Adirondacks' },
  { site: '01315500', slug: 'hudson-river-north-creek', label: 'Hudson River (North Creek)', region: 'Adirondacks' },
  { site: '01350000', slug: 'schoharie-creek', label: 'Schoharie Creek', region: 'Catskills' },
  { site: '0136219503', slug: 'esopus-big-indian', label: 'Esopus Creek (Big Indian)', region: 'Catskills' },
  { site: '013621955', slug: 'birch-creek-big-indian', label: 'Birch Creek', region: 'Catskills' },
  { site: '01362200', slug: 'esopus-allaben', label: 'Esopus Creek (Allaben)', region: 'Catskills' },
  { site: '01362370', slug: 'stony-clove-creek', label: 'Stony Clove Creek', region: 'Catskills' },
  { site: '01362500', slug: 'esopus-coldbrook', label: 'Esopus Creek (Coldbrook)', region: 'Catskills' },
  { site: '01363556', slug: 'esopus-lomontville', label: 'Esopus Creek (Lomontville)', region: 'Catskills' },
  { site: '01387500', slug: 'ramapo-river', label: 'Ramapo River', region: 'New Jersey' },
  { site: '01417500', slug: 'east-branch-delaware-harvard', label: 'East Branch Delaware (Harvard)', region: 'Catskills' },
  { site: '01419500', slug: 'willowemoc-creek', label: 'Willowemoc Creek', region: 'Catskills' },
  { site: '01420500', slug: 'beaver-kill', label: 'Beaver Kill', region: 'Catskills' },
  { site: '01421500', slug: 'east-branch-delaware-hancock', label: 'East Branch Delaware (Hancock)', region: 'Catskills' },
  { site: '01423000', slug: 'west-branch-delaware-walton', label: 'West Branch Delaware (Walton)', region: 'Catskills' },
  { site: '01425000', slug: 'west-branch-delaware-stilesville', label: 'West Branch Delaware (Stilesville)', region: 'Catskills' },
  { site: '01426500', slug: 'west-branch-delaware-hale-eddy', label: 'West Branch Delaware (Hale Eddy)', region: 'Catskills' },
  { site: '01427000', slug: 'west-branch-delaware-hancock', label: 'West Branch Delaware (Hancock)', region: 'Catskills' },
  { site: '01431500', slug: 'lackawaxen-river', label: 'Lackawaxen River', region: 'Pennsylvania' },
  { site: '0143400680', slug: 'east-branch-neversink-denning', label: 'East Branch Neversink (Denning)', region: 'Catskills' },
  { site: '01434021', slug: 'west-branch-neversink-winnisook', label: 'West Branch Neversink (Winnisook)', region: 'Catskills' },
  { site: '01434025', slug: 'biscuit-brook', label: 'Biscuit Brook', region: 'Catskills' },
  { site: '01434498', slug: 'west-branch-neversink-claryville', label: 'West Branch Neversink (Claryville)', region: 'Catskills' },
  { site: '01435000', slug: 'neversink-river', label: 'Neversink River', region: 'Catskills' },
  { site: '01440000', slug: 'flat-brook', label: 'Flat Brook', region: 'New Jersey' },
  { site: '01442500', slug: 'brodhead-creek', label: 'Brodhead Creek', region: 'Pennsylvania' },
  { site: '01443500', slug: 'paulins-kill', label: 'Paulins Kill', region: 'New Jersey' },
  { site: '01445500', slug: 'pequest-river', label: 'Pequest River', region: 'New Jersey' },
  { site: '01447500', slug: 'lehigh-river', label: 'Lehigh River', region: 'Pennsylvania' },
  { site: '01457000', slug: 'musconetcong-river', label: 'Musconetcong River', region: 'New Jersey' },
  { site: '01539000', slug: 'fishing-creek-pa', label: 'Fishing Creek', region: 'Pennsylvania' },
  { site: '04253296', slug: 'buck-creek', label: 'Buck Creek', region: 'Adirondacks' },
  { site: '04274185', slug: 'white-brook', label: 'White Brook', region: 'Adirondacks' },
  { site: '04275000', slug: 'east-branch-ausable', label: 'East Branch Ausable River', region: 'Adirondacks' },
  { site: '04288000', slug: 'mad-river', label: 'Mad River', region: 'Greens' },
  { site: '04292000', slug: 'lamoille-river', label: 'Lamoille River', region: 'Greens' },
  { site: '04294000', slug: 'missisquoi-river', label: 'Missisquoi River', region: 'Greens' },
] as const satisfies readonly FreshwaterCuratedPlace[];

/** Premier fisheries surface first in the home place selector and `/places` freshwater browse. */
export const FRESHWATER_DIRECTORY_RANK: readonly string[] = [
  '01420500',
  '01435000',
  '01362200',
  '01419500',
  '01423000',
  '04275000',
  '01168500',
  '01188090',
  '01199000',
  '010642505',
  '01137500',
  '01144000',
  '04288000',
  '01029100',
];

const CURATED_BY_SITE = new Map(CURATED_FRESHWATER_PLACES.map((row) => [row.site, row]));
const CURATED_SLUG_BY_SITE = new Map(CURATED_FRESHWATER_PLACES.map((row) => [row.site, row.slug]));
const RANK_BY_SITE = new Map(FRESHWATER_DIRECTORY_RANK.map((site, index) => [site, index]));

const RIVER_GAUGE_GEO = new Map<
  string,
  { lat: number; lon: number; usgsName: string }
>();

for (const feature of WATER_STATIONS_GEOJSON.features) {
  if (feature.properties.kind !== 'river') continue;
  const id = feature.properties.id;
  const [lon, lat] = feature.geometry.coordinates;
  if (typeof lat !== 'number' || typeof lon !== 'number') continue;
  RIVER_GAUGE_GEO.set(id, {
    lat,
    lon,
    usgsName: plainWaterName(feature.properties.name ?? `USGS ${id}`),
  });
}

export function curatedFreshwaterBySite(site: string): FreshwaterCuratedPlace | null {
  return CURATED_BY_SITE.get(site) ?? null;
}

export function freshwaterPlaceSlug(site: string): string | null {
  return CURATED_SLUG_BY_SITE.get(site) ?? null;
}

/** Display name for POI rows — never a bare `USGS <digits>` code. */
export function freshwaterPlaceDisplayName(site: string): string {
  const curated = CURATED_BY_SITE.get(site);
  if (curated) return curated.label;
  const geo = RIVER_GAUGE_GEO.get(site);
  if (geo) return geo.usgsName;
  return `USGS gauge ${site}`;
}

export function riverGaugeGeo(site: string): { lat: number; lon: number } | null {
  const geo = RIVER_GAUGE_GEO.get(site);
  if (!geo) return null;
  return { lat: geo.lat, lon: geo.lon };
}

export function freshwaterDirectoryRank(site: string): number {
  return RANK_BY_SITE.get(site) ?? 10_000;
}

export function compareFreshwaterDirectory(a: CuratedGauge, b: CuratedGauge): number {
  const ra = freshwaterDirectoryRank(a.site);
  const rb = freshwaterDirectoryRank(b.site);
  if (ra !== rb) return ra - rb;
  return freshwaterPlaceDisplayName(a.site).localeCompare(freshwaterPlaceDisplayName(b.site));
}

export function assertCuratedFreshwaterCoversCatalog(): void {
  const catalogSites = new Set(MOUNTAIN_GAUGES.map((row) => row.site));
  const curatedSites = new Set(CURATED_FRESHWATER_PLACES.map((row) => row.site));
  if (catalogSites.size !== curatedSites.size) {
    const missing = [...catalogSites].filter((site) => !curatedSites.has(site));
    const extra = [...curatedSites].filter((site) => !catalogSites.has(site));
    throw new Error(`Curated freshwater places out of sync: missing ${missing.join(', ')} extra ${extra.join(', ')}`);
  }
}