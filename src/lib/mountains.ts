import pairsFile from '../../config/mountains/list-pairs.json';
import { loadChallenges, type Challenge } from '@/lib/challenges';
import { allMountainPlaces } from '@/lib/mountain-weather/places';
import { canonicalPlaceId, placeHref, type MountainStateCode } from '@/lib/mountain-weather/slugs';

/**
 * One mountain, whichever list knows it. A weather place and a challenge-list peak that are the same mountain
 * (config/mountains/list-pairs.json) are one row; the list's elevation is the official one. The list peaks stay
 * as child entries under it (`peaks`), keeping their own slugs.
 */
export type MountainPeakEntry = { slug: string; listId: string; listShort: string; listName: string };

export type Mountain = {
  /** The weather place id when there is one, else the list peak slug. */
  id: string;
  name: string;
  elevationFt: number | null;
  lat: number;
  lng: number;
  state: MountainStateCode | null;
  sectionTitle: string | null;
  isBase: boolean;
  /** Set when a weather forecast page exists for this mountain. */
  place: { id: string; state: MountainStateCode; sectionId: string } | null;
  peaks: MountainPeakEntry[];
};

type PairsFile = { pairs: Array<{ peak: string; place: string }> };

/** Which state a list implies, for list-only mountains (Catskills are NY). */
const LIST_STATE: Record<string, MountainStateCode> = { adk46: 'ny', cat3500: 'ny', nh48: 'nh', vt4000: 'vt', me4000: 'me' };

export function buildMountains(challenges: Challenge[] = loadChallenges()): Mountain[] {
  const places = allMountainPlaces();
  const pairs = new Map((pairsFile as PairsFile).pairs.map((p) => [p.peak, p.place]));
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

  for (const challenge of challenges) {
    for (const peak of challenge.peaks) {
      const entry: MountainPeakEntry = { slug: peak.slug, listId: challenge.id, listShort: challenge.short, listName: challenge.name };
      const target = pairs.get(peak.slug);
      if (target) {
        const mountain = byPlace.get(target);
        if (!mountain) throw new Error(`${peak.slug} is paired with ${target}, which is not a weather place.`);
        mountain.peaks.push(entry);
        // The list is the official source for a peak's height and top.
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

/** The weather place that is the same mountain as a list peak, or null when it has none (neighbors do not count). */
export function pairedPlaceId(peakSlug: string): string | null {
  return (pairsFile as PairsFile).pairs.find((pair) => pair.peak === peakSlug)?.place ?? null;
}

/** Canonical mountain page: paired weather place when one exists, else the peak check-off page. */
export function challengePeakHref(peakSlug: string): string {
  const place = pairedPlaceId(peakSlug);
  return place ? placeHref(place) : `/peaks/${peakSlug}`;
}

/** Unified mountain row for a catalog place id, if the place is in the directory. */
export function mountainForPlaceId(placeId: string): Mountain | null {
  const id = canonicalPlaceId(placeId);
  return buildMountains().find((mountain) => mountain.id === id) ?? null;
}
