import placesJson from '../../../config/mountain-weather/places.json';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';
import { canonicalPlaceId, resolveMountainStateSlug, type MountainStateCode } from '@/lib/mountain-weather/slugs';
import type { MountainPlace, MountainSection, MountainState } from '@/lib/mountain-weather/places';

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
  version: number;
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

function mountainPlaceFromJson(raw: MountainPlaceJson): MountainPlace {
  const { lon, ...rest } = raw;
  return { ...rest, lng: lon };
}

const FILE = placesJson as PlacesFile;

const MOUNTAIN_STATES: MountainState[] = FILE.states.map((state) => ({
  code: state.code,
  name: state.name,
  sections: state.sections.map((section) => ({
    id: section.id,
    title: section.title,
    places: section.places.map(mountainPlaceFromJson),
  })),
}));

/** Scripts and catalog import only — not for runtime pages. */
export function allMountainPlacesFromFiles(): Array<
  MountainPlace & { state: MountainStateCode; sectionId: string; sectionTitle: string }
> {
  return MOUNTAIN_STATES.flatMap((state) =>
    state.sections.flatMap((section) =>
      section.places.map((place) => ({
        ...place,
        state: state.code,
        sectionId: section.id,
        sectionTitle: section.title,
      })),
    ),
  );
}

export function findMountainPlaceFromFiles(
  placeId: string,
): (MountainPlace & { state: MountainStateCode; sectionId: string; sectionTitle: string }) | null {
  const wanted = canonicalPlaceId(placeId);
  return allMountainPlacesFromFiles().find((place) => place.id === wanted) ?? null;
}

export function getMountainStateFromFiles(codeOrSlug: string): MountainState | null {
  const code = resolveMountainStateSlug(codeOrSlug);
  if (!code) return null;
  return MOUNTAIN_STATES.find((state) => state.code === code) ?? null;
}

export function getMountainSectionFromFiles(stateCodeOrSlug: string, sectionId: string): MountainSection | null {
  const state = getMountainStateFromFiles(stateCodeOrSlug);
  return state?.sections.find((section) => section.id === sectionId) ?? null;
}