import pairsFile from '../../../../config/mountains/list-pairs.json';
import placesJson from '../../../../config/mountain-weather/places.json';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';
import type { MountainStateCode } from '@/lib/mountain-weather/slugs';
import { loadChallengesFromFiles } from '@/lib/catalog/import/challenges-from-files';
import type { Challenge } from '@/lib/challenges/validate';

/** Import / tests only — runtime uses Postgres blobs via `@/lib/mountains`. */
export type MountainPeakEntry = { slug: string; listId: string; listShort: string; listName: string };

export type Mountain = {
  id: string;
  name: string;
  elevationFt: number | null;
  lat: number;
  lng: number;
  state: MountainStateCode | null;
  sectionTitle: string | null;
  isBase: boolean;
  place: { id: string; state: MountainStateCode; sectionId: string } | null;
  peaks: MountainPeakEntry[];
};

type PairsFile = { pairs: Array<{ peak: string; place: string }> };
type MountainPlaceJson = {
  id: string;
  name: string;
  lat: number;
  lon: number;
  elevationFt: number | null;
  office: MountainWfo;
  gridId?: string;
  isBase: boolean;
};

type PlacesFile = {
  states: Array<{
    code: MountainStateCode;
    name: string;
    sections: Array<{
      id: string;
      title: string;
      places: MountainPlaceJson[];
    }>;
  }>;
};

const LIST_STATE: Record<string, MountainStateCode> = { adk46: 'ny', cat3500: 'ny', nh48: 'nh', vt4000: 'vt', me4000: 'me' };

function allMountainPlacesFromFile() {
  const file = placesJson as PlacesFile;
  return file.states.flatMap((state) =>
    state.sections.flatMap((section) =>
      section.places.map((place) => ({
        id: place.id,
        name: place.name,
        lat: place.lat,
        lng: place.lon,
        elevationFt: place.elevationFt,
        office: place.office,
        gridId: place.gridId,
        isBase: place.isBase,
        state: state.code,
        sectionId: section.id,
        sectionTitle: section.title,
      })),
    ),
  );
}

export function buildMountainsFromFiles(challenges: Challenge[] = loadChallengesFromFiles()): Mountain[] {
  const places = allMountainPlacesFromFile();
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
      const entry: MountainPeakEntry = {
        slug: peak.slug,
        listId: challenge.id,
        listShort: challenge.short,
        listName: challenge.name,
      };
      const target = pairs.get(peak.slug);
      if (target) {
        const mountain = byPlace.get(target);
        if (!mountain) throw new Error(`${peak.slug} is paired with ${target}, which is not a weather place.`);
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

export function pairedPlaceIdFromFiles(peakSlug: string): string | null {
  return (pairsFile as PairsFile).pairs.find((pair) => pair.peak === peakSlug)?.place ?? null;
}