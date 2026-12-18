import { buildMountains, type Mountain } from '@/lib/mountains';
import { placeHref } from '@/lib/mountain-weather/slugs';
import { placeStateName } from '@/lib/places-regions';

export type MountainBrowseRow = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  elevationFt: number | null;
  state: string;
  stateName: string;
  sectionTitle: string | null;
  lists: string[];
  /** Curated dashboard at `/places/[slug]` when present. */
  placeHref: string | null;
  /** Primary detail link: place page or first challenge peak page. */
  detailHref: string;
  peakSlugs: string[];
  isBase: boolean;
};

function rowFromMountain(m: Mountain): MountainBrowseRow | null {
  const state = (m.state ?? 'ny').toLowerCase();
  const placeHrefVal = m.place ? placeHref(m.place.id) : null;
  const peakSlug = m.peaks[0]?.slug;
  const detailHref = placeHrefVal ?? (peakSlug ? `/peaks/${peakSlug}` : null);
  if (!detailHref) return null;
  return {
    id: m.id,
    name: m.name,
    lat: m.lat,
    lng: m.lng,
    elevationFt: m.elevationFt,
    state,
    stateName: placeStateName(state),
    sectionTitle: m.sectionTitle,
    lists: m.peaks.map((p) => p.listShort),
    placeHref: placeHrefVal,
    detailHref,
    peakSlugs: m.peaks.map((p) => p.slug),
    isBase: m.isBase,
  };
}

export async function buildMountainBrowseRows(): Promise<MountainBrowseRow[]> {
  return (await buildMountains())
    .map(rowFromMountain)
    .filter((row): row is MountainBrowseRow => row != null)
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}