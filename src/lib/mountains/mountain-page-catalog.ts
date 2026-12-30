import { allPeaks } from '@/lib/challenges';
import { buildMountains, pairedPlaceId, type Mountain } from '@/lib/mountains';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';
import {
  allMountainPlaces,
  findMountainPlaceCatalogEntry,
  type MountainPlace,
} from '@/lib/mountain-weather/places';
import { canonicalPlaceId, type MountainStateCode } from '@/lib/mountain-weather/slugs';
import { distanceM } from '@/lib/peak-finder/geo';

const LIST_STATE: Record<string, MountainStateCode> = {
  adk46: 'ny',
  cat3500: 'ny',
  nh48: 'nh',
  vt4000: 'vt',
  me4000: 'me',
};

export type MountainPageCatalog = MountainPlace & {
  state: MountainStateCode;
  sectionId: string;
  sectionTitle: string;
  /** When true, the row comes from `config/mountain-weather/places.json`. */
  curated: boolean;
};

async function officeNearSummit(lat: number, lng: number): Promise<MountainWfo> {
  let best: { office: MountainWfo; distanceM: number } | null = null;
  for (const place of await allMountainPlaces()) {
    const d = distanceM(lat, lng, place.lat, place.lng);
    if (d > 120_000) continue;
    if (!best || d < best.distanceM) best = { office: place.office, distanceM: d };
  }
  return best?.office ?? 'BTV';
}

async function catalogFromMountain(mountain: Mountain, curated: boolean): Promise<MountainPageCatalog> {
  const peak = mountain.peaks[0];
  const state = (mountain.state ?? LIST_STATE[peak?.listId ?? ''] ?? 'ny') as MountainStateCode;
  const sectionId = mountain.place?.sectionId ?? peak?.listId ?? 'peaks';
  const sectionTitle = mountain.sectionTitle ?? peak?.listName ?? 'Challenge peaks';
  if (curated && mountain.place) {
    const entry = await findMountainPlaceCatalogEntry(mountain.place.id);
    if (entry) return { ...entry, curated: true };
  }
  return {
    id: mountain.id,
    name: mountain.name,
    lat: mountain.lat,
    lng: mountain.lng,
    elevationFt: mountain.elevationFt,
    office: await officeNearSummit(mountain.lat, mountain.lng),
    isBase: mountain.isBase,
    state,
    sectionId,
    sectionTitle,
    curated,
  };
}

/**
 * Resolves any mountain detail slug: curated place ids, paired peak slugs, or list-only peak slugs.
 */
export async function resolveMountainPageCatalog(slug: string): Promise<MountainPageCatalog | null> {
  const wanted = canonicalPlaceId(slug.trim());
  const curated = await findMountainPlaceCatalogEntry(wanted);
  if (curated) return { ...curated, curated: true };

  const pairedPlace = await pairedPlaceId(wanted);
  if (pairedPlace) {
    const fromPair = await findMountainPlaceCatalogEntry(pairedPlace);
    if (fromPair) return { ...fromPair, curated: true };
  }

  const peaks = await allPeaks();
  const peak = peaks.find((item) => item.slug === wanted);
  const mountains = await buildMountains();
  if (!peak) {
    const mountain = mountains.find((row) => row.id === wanted);
    if (!mountain) return null;
    return catalogFromMountain(mountain, Boolean(mountain.place));
  }

  const mountain = mountains.find((row) => row.peaks.some((entry) => entry.slug === peak.slug));
  if (!mountain || mountain.place) {
    if (mountain?.place) {
      const fromPlace = await findMountainPlaceCatalogEntry(mountain.place.id);
      if (fromPlace) return { ...fromPlace, curated: true };
    }
    return null;
  }
  return catalogFromMountain(mountain, false);
}

export function mountainPageCanonicalId(catalog: MountainPageCatalog): string {
  return canonicalPlaceId(catalog.id);
}
/** One sentence for search results and link previews of a mountain page. */
export function placePageDescription(name: string): string {
  return `${name} forecast, live station readings, webcams, radar and snow.`;
}
