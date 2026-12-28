import type { FishingRegion } from '@/lib/fishing/gauges';

/** State codes used on `/places` (broader than the mountain weather states). */
export const PLACE_STATE_CODES = ['ny', 'vt', 'nh', 'me', 'ma', 'ct', 'ri', 'nj', 'pa'] as const;
export type PlaceStateCode = (typeof PLACE_STATE_CODES)[number];

export const PLACE_STATE_LABELS: Record<PlaceStateCode, string> = {
  ny: 'NY',
  vt: 'VT',
  nh: 'NH',
  me: 'ME',
  ma: 'MA',
  ct: 'CT',
  ri: 'RI',
  nj: 'NJ',
  pa: 'PA',
};

export const PLACE_STATE_NAMES: Record<PlaceStateCode, string> = {
  ny: 'New York',
  vt: 'Vermont',
  nh: 'New Hampshire',
  me: 'Maine',
  ma: 'Massachusetts',
  ct: 'Connecticut',
  ri: 'Rhode Island',
  nj: 'New Jersey',
  pa: 'Pennsylvania',
};

const PLACE_STATE_SET = new Set<string>(PLACE_STATE_CODES);

export function isPlaceStateCode(raw: string | undefined | null): raw is PlaceStateCode {
  return typeof raw === 'string' && PLACE_STATE_SET.has(raw.toLowerCase()) && (PLACE_STATE_CODES as readonly string[]).includes(raw.toLowerCase());
}

export function placeStateName(code: string): string {
  const key = code.toLowerCase() as PlaceStateCode;
  return PLACE_STATE_NAMES[key] ?? code.toUpperCase();
}

const FISHING_REGION_STATE: Record<FishingRegion, PlaceStateCode> = {
  Catskills: 'ny',
  Adirondacks: 'ny',
  'New York': 'ny',
  Greens: 'vt',
  Whites: 'nh',
  Maine: 'me',
  'Rhode Island': 'ri',
  'New Jersey': 'nj',
  Pennsylvania: 'pa',
  Connecticut: 'ct',
  Massachusetts: 'ma',
};

export function stateCodeForFishingRegion(region: FishingRegion): PlaceStateCode {
  return FISHING_REGION_STATE[region];
}

const FRESHWATER_GEO_REGIONS: Record<string, { id: string; title: string }> = {
  Catskills: { id: 'catskills', title: 'Catskills' },
  Adirondacks: { id: 'adirondacks', title: 'Adirondacks' },
  Greens: { id: 'greens', title: 'Greens' },
  Whites: { id: 'whites', title: 'Whites' },
  Maine: { id: 'interior-maine', title: 'Interior Maine' },
};

/** Freshwater gauges: geographic regions only — never a state name as region. */
export function freshwaterPlaceRegion(region: FishingRegion): { sectionId: string; sectionTitle: string } {
  const geo = FRESHWATER_GEO_REGIONS[region];
  if (geo) return { sectionId: geo.id, sectionTitle: geo.title };
  return { sectionId: '', sectionTitle: '' };
}

const MOUNTAIN_SECTION_CANONICAL: Record<string, { id: string; title: string }> = {
  'adirondack-high-peaks': { id: 'adirondacks', title: 'Adirondacks' },
  'northern-adirondacks': { id: 'adirondacks', title: 'Adirondacks' },
  'central-southern-adirondacks': { id: 'adirondacks', title: 'Adirondacks' },
  'catskill-mountains': { id: 'catskills', title: 'Catskills' },
  shawangunks: { id: 'shawangunks', title: 'Shawangunks' },
  'hudson-highlands': { id: 'hudson-highlands', title: 'Hudson Highlands' },
  'thacher-park': { id: 'capital-region', title: 'Capital Region' },
  'jay-peak': { id: 'greens', title: 'Greens' },
  'northern-greens': { id: 'greens', title: 'Greens' },
  'central-greens': { id: 'greens', title: 'Greens' },
  'southern-greens': { id: 'greens', title: 'Greens' },
  'northeast-kingdom': { id: 'greens', title: 'Greens' },
  'presidential-range': { id: 'whites', title: 'Whites' },
  'mount-washington-valley': { id: 'whites', title: 'Whites' },
  'franconia-pemi': { id: 'whites', title: 'Whites' },
  'rumney-climbing': { id: 'whites', title: 'Whites' },
  'monadnock-region': { id: 'monadnock', title: 'Monadnock' },
  'baxter-state-park': { id: 'katahdin', title: 'Katahdin' },
  'mahoosucs-bigelow': { id: 'western-maine', title: 'Western Maine' },
  'western-maine': { id: 'western-maine', title: 'Western Maine' },
  'northern-maine': { id: 'northern-maine', title: 'Northern Maine' },
  acadia: { id: 'acadia', title: 'Acadia' },
  'midcoast-maine': { id: 'midcoast-maine', title: 'Midcoast Maine' },
  berkshires: { id: 'berkshires', title: 'Berkshires' },
  'delaware-water-gap': { id: 'delaware-water-gap', title: 'Delaware Water Gap' },
};

export function normalizeMountainPlaceRegion(sectionId: string, sectionTitle: string): { sectionId: string; sectionTitle: string } {
  const hit = MOUNTAIN_SECTION_CANONICAL[sectionId];
  if (hit) return { sectionId: hit.id, sectionTitle: hit.title };
  if (!sectionId.trim()) return { sectionId: '', sectionTitle: '' };
  return { sectionId, sectionTitle: sectionTitle.trim() || sectionId };
}

const SALTWATER_COAST_BY_SLUG: Record<string, { id: string; title: string }> = {
  'great-kills': { id: 'staten-island-ny-harbor', title: 'Staten Island / NY Harbor' },
  'fort-wadsworth': { id: 'staten-island-ny-harbor', title: 'Staten Island / NY Harbor' },
  'conference-house': { id: 'staten-island-ny-harbor', title: 'Staten Island / NY Harbor' },
  'st-george': { id: 'staten-island-ny-harbor', title: 'Staten Island / NY Harbor' },
  montauk: { id: 'long-island', title: 'Long Island' },
  'the-battery': { id: 'nyc-harbor', title: 'NYC Harbor' },
  'kings-point': { id: 'long-island', title: 'Long Island' },
  'sandy-hook': { id: 'jersey-shore', title: 'Jersey Shore' },
  'atlantic-city': { id: 'jersey-shore', title: 'Jersey Shore' },
  'cape-may': { id: 'jersey-shore', title: 'Jersey Shore' },
  'new-london': { id: 'connecticut-coast', title: 'Connecticut Coast' },
  bridgeport: { id: 'connecticut-coast', title: 'Connecticut Coast' },
  'new-haven': { id: 'connecticut-coast', title: 'Connecticut Coast' },
  newport: { id: 'rhode-island-coast', title: 'Rhode Island Coast' },
  providence: { id: 'rhode-island-coast', title: 'Rhode Island Coast' },
  boston: { id: 'boston-harbor', title: 'Boston Harbor' },
  'woods-hole': { id: 'cape-cod-islands', title: 'Cape Cod & Islands' },
  nantucket: { id: 'cape-cod-islands', title: 'Cape Cod & Islands' },
  chatham: { id: 'cape-cod-islands', title: 'Cape Cod & Islands' },
  'seavey-island': { id: 'nh-seacoast', title: 'NH Seacoast' },
  portland: { id: 'maine-coast', title: 'Maine Coast' },
  'bar-harbor': { id: 'maine-coast', title: 'Maine Coast' },
  eastport: { id: 'maine-coast', title: 'Maine Coast' },
};

export function saltwaterCoastRegion(slug: string): { sectionId: string; sectionTitle: string } {
  const hit = SALTWATER_COAST_BY_SLUG[slug.toLowerCase()];
  if (hit) return { sectionId: hit.id, sectionTitle: hit.title };
  return { sectionId: '', sectionTitle: '' };
}

/** Maps a URL `region` token to the canonical section id used on rows. */
export function canonicalPlaceRegionFilter(raw: string): string | null {
  const key = raw.trim();
  if (!key) return null;
  const mountain = MOUNTAIN_SECTION_CANONICAL[key];
  if (mountain) return mountain.id;
  for (const row of Object.values(MOUNTAIN_SECTION_CANONICAL)) {
    if (row.id === key) return row.id;
  }
  for (const row of Object.values(SALTWATER_COAST_BY_SLUG)) {
    if (row.id === key) return row.id;
  }
  for (const row of Object.values(FRESHWATER_GEO_REGIONS)) {
    if (row.id === key) return row.id;
  }
  return null;
}