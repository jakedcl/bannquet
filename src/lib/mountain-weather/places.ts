import { cache } from 'react';
import type { MountainWfo } from '@/lib/mountain-weather/nws-office';
import { canonicalPlaceId, resolveMountainStateSlug, type MountainStateCode } from '@/lib/mountain-weather/slugs';
import { getCatalogBlob } from '@/lib/catalog/blobs';
import { CATALOG_BLOB_KEYS } from '@/lib/catalog/blob-keys';

export type MountainPlace = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  elevationFt: number | null;
  /** NWS WFO from api.weather.gov/points (properties.cwa). */
  office: MountainWfo;
  gridId?: string;
  isBase: boolean;
};

export type MountainSection = {
  id: string;
  title: string;
  places: MountainPlace[];
};

export type MountainState = {
  code: MountainStateCode;
  name: string;
  sections: MountainSection[];
};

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

function mountainStateFromJson(state: PlacesFile['states'][number]): MountainState {
  return {
    code: state.code,
    name: state.name,
    sections: state.sections.map((section) => ({
      id: section.id,
      title: section.title,
      places: section.places.map(mountainPlaceFromJson),
    })),
  };
}

async function readPlacesFile(): Promise<PlacesFile> {
  return getCatalogBlob<PlacesFile>(CATALOG_BLOB_KEYS.mountainWeatherPlaces);
}

export const loadMountainStates = cache(async (): Promise<MountainState[]> => {
  const file = await readPlacesFile();
  return file.states.map(mountainStateFromJson);
});

export {
  STATE_CODES,
  type MountainStateCode,
  mountainStateSlug,
  resolveMountainStateSlug,
  isMountainStateSlug,
} from '@/lib/mountain-weather/slugs';

export function isMountainStateCode(value: string): value is MountainStateCode {
  return resolveMountainStateSlug(value) !== null;
}

export async function getMountainState(codeOrSlug: string): Promise<MountainState | null> {
  const code = resolveMountainStateSlug(codeOrSlug);
  if (!code) return null;
  const states = await loadMountainStates();
  return states.find((state) => state.code === code) ?? null;
}

export async function getMountainSection(stateCodeOrSlug: string, sectionId: string): Promise<MountainSection | null> {
  const state = await getMountainState(stateCodeOrSlug);
  return state?.sections.find((section) => section.id === sectionId) ?? null;
}

export async function getMountainPlace(
  stateCodeOrSlug: string,
  sectionId: string,
  placeId: string,
): Promise<MountainPlace | null> {
  const section = await getMountainSection(stateCodeOrSlug, sectionId);
  const wanted = canonicalPlaceId(placeId);
  return section?.places.find((place) => place.id === wanted) ?? null;
}

export async function findMountainPlaceCatalogEntry(
  placeId: string,
): Promise<(MountainPlace & { state: MountainStateCode; sectionId: string; sectionTitle: string }) | null> {
  const wanted = canonicalPlaceId(placeId);
  const places = await allMountainPlaces();
  return places.find((place) => place.id === wanted) ?? null;
}

export const allMountainPlaces = cache(
  async (): Promise<Array<MountainPlace & { state: MountainStateCode; sectionId: string; sectionTitle: string }>> => {
    const states = await loadMountainStates();
    return states.flatMap((state) =>
      state.sections.flatMap((section) =>
        section.places.map((place) => ({
          ...place,
          state: state.code,
          sectionId: section.id,
          sectionTitle: section.title,
        })),
      ),
    );
  },
);

export async function placeCount(): Promise<number> {
  const places = await allMountainPlaces();
  return places.length;
}

export function summitOfSection(section: MountainSection): MountainPlace | null {
  const summits = section.places.filter((place) => !place.isBase);
  const pool = summits.length > 0 ? summits : section.places;
  if (pool.length === 0) return null;
  return pool.reduce((best, place) => {
    const elev = place.elevationFt ?? 0;
    const bestElev = best.elevationFt ?? 0;
    return elev >= bestElev ? place : best;
  });
}