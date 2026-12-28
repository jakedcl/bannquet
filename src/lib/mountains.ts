import { cache } from 'react';
import { getCatalogBlob } from '@/lib/catalog/blobs';
import { CATALOG_BLOB_KEYS } from '@/lib/catalog/blob-keys';
import {
  buildMountainsFromFiles,
  type Mountain,
  type MountainPeakEntry,
} from '@/lib/catalog/import/mountains-from-files';
import { catalogPeakPairs } from '@/db/schema';
import { getDb } from '@/db';
import type { Challenge } from '@/lib/challenges/validate';
import { loadChallenges } from '@/lib/challenges';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { canonicalPlaceId, placeHref, type MountainStateCode } from '@/lib/mountain-weather/slugs';
import { challengePeakHref } from '@/lib/mountains/challenge-peak-href';

export type { Mountain, MountainPeakEntry };

type PairsFile = { pairs: Array<{ peak: string; place: string }> };

const LIST_STATE: Record<string, MountainStateCode> = { adk46: 'ny', cat3500: 'ny', nh48: 'nh', vt4000: 'vt', me4000: 'me' };

const peakPlacePairMap = cache(async (): Promise<Map<string, string>> => {
  try {
    const rows = await getDb().select().from(catalogPeakPairs);
    if (rows.length > 0) {
      return new Map(rows.map((row) => [row.peakSlug, row.placeId]));
    }
  } catch {
    // Tests without DATABASE_URL fall through to blob.
  }
  const pairsFile = await getCatalogBlob<PairsFile>(CATALOG_BLOB_KEYS.peakPlacePairs);
  return new Map(pairsFile.pairs.map((p) => [p.peak, p.place]));
});

export async function buildMountains(challenges?: Challenge[]): Promise<Mountain[]> {
  const lists = challenges ?? (await loadChallenges());
  const places = await allMountainPlaces();
  return mountainsFrom(places, lists, await peakPlacePairMap());
}

/**
 * Pairs come from the shared database, which a newer deploy can update before this build is replaced. A pair to a place
 * this build does not have leaves the peak on its own, so pages keep loading. The file version still throws (tests, import).
 */
export function mountainsFrom(
  places: Awaited<ReturnType<typeof allMountainPlaces>>,
  lists: Challenge[],
  pairs: Map<string, string>,
): Mountain[] {
  const byPlace = new Map<string, Mountain>();
  const mountains: Mountain[] = [];

  for (const place of places) {
    const mountain: Mountain = {
      id: place.id,
      name: place.name,
      elevationFt: place.elevationFt,
      lat: place.lat,
      lng: place.lng,
      state: place.state,
      sectionTitle: place.sectionTitle,
      isBase: place.isBase,
      place: { id: place.id, state: place.state, sectionId: place.sectionId },
      peaks: [],
    };
    byPlace.set(place.id, mountain);
    mountains.push(mountain);
  }

  for (const challenge of lists) {
    for (const peak of challenge.peaks) {
      const entry: MountainPeakEntry = {
        slug: peak.slug,
        listId: challenge.id,
        listShort: challenge.short,
        listName: challenge.name,
      };
      const mountain = byPlace.get(pairs.get(peak.slug) ?? '');
      if (mountain) {
        mountain.peaks.push(entry);
        mountain.elevationFt = peak.elevationFt;
        mountain.lat = peak.lat;
        mountain.lng = peak.lng;
      } else {
        mountains.push({
          id: peak.slug,
          name: peak.name,
          elevationFt: peak.elevationFt,
          lat: peak.lat,
          lng: peak.lng,
          state: LIST_STATE[challenge.id] ?? null,
          sectionTitle: challenge.name,
          isBase: false,
          place: null,
          peaks: [entry],
        });
      }
    }
  }
  return mountains;
}

/** @deprecated tests and import use `buildMountainsFromFiles` */
export { buildMountainsFromFiles };

export async function pairedPlaceId(peakSlug: string): Promise<string | null> {
  const pairs = await peakPlacePairMap();
  return pairs.get(peakSlug) ?? null;
}

/** File pairing for tests and import. Runtime pages use `challengePeakHrefFromCatalog`. */
export { challengePeakHref };

/** Challenge-peak page link from `catalog_peak_pairs` (blob fallback). */
export async function challengePeakHrefFromCatalog(peakSlug: string): Promise<string> {
  const place = await pairedPlaceId(peakSlug);
  return placeHref(place ?? peakSlug);
}

export async function challengePeakHrefsFromCatalog(peakSlugs: string[]): Promise<Record<string, string>> {
  const pairs = await peakPlacePairMap();
  return Object.fromEntries(peakSlugs.map((slug) => [slug, placeHref(pairs.get(slug) ?? slug)]));
}

/** Unified mountain row for a place or peak slug used on `/places/[slug]`. */
export async function mountainForPlaceId(placeId: string): Promise<Mountain | null> {
  const id = canonicalPlaceId(placeId);
  const mountains = await buildMountains();
  return mountains.find((mountain) => mountain.id === id) ?? null;
}
