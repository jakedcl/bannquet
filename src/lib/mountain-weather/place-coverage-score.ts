import { allMountainPlaces, loadMountainStates, type MountainPlace } from '@/lib/mountain-weather/places';

type CatalogPlace = MountainPlace & { state: import('@/lib/mountain-weather/slugs').MountainStateCode; sectionId: string; sectionTitle: string };
import { avalancheBindingForPlace } from '@/lib/mountain-weather/avalanche-bindings';
import { snowStakeLinksForPlace } from '@/lib/mountain-weather/snow-place-extras';
import { snowMeasuredBindingsForPlace } from '@/lib/mountain-weather/snow-measured-bindings';
import { sourceBindingForPlace, type PlaceSourceBinding } from '@/lib/mountain-weather/source-bindings';
import { stationBindingForPlace, visibleStationBindings } from '@/lib/mountain-weather/station-bindings';
import { webcamsForPlace } from '@/lib/mountain-weather/webcams.server';
import { mountainWeatherPath, type MountainStateCode } from '@/lib/mountain-weather/slugs';
function countSource(binding: PlaceSourceBinding | null) {
  if (!binding) return { rec: 0, avg: 0, allLocations: 0, balloon: 0 };
  const rec = Array.isArray(binding.rec) ? binding.rec.length : binding.rec ? 1 : 0;
  const avg = Array.isArray(binding.avg) ? binding.avg.length : binding.avg ? 1 : 0;
  const allLocations = Array.isArray(binding.allLocations) ? binding.allLocations.length : binding.allLocations ? 1 : 0;
  const balloon = binding.balloon ? 1 : 0;
  return { rec, avg, allLocations, balloon };
}

/** Config-bound richness (stations, webcams, forecast sources, snow, avalanche). */
export async function placeCoverageScore(placeId: string): Promise<number> {
  const src = countSource(sourceBindingForPlace(placeId));
  const stations = visibleStationBindings(placeId).length;
  const webcams = (await webcamsForPlace(placeId)).length;
  const snowMeas = snowMeasuredBindingsForPlace(placeId).length;
  const snowStakes = (await snowStakeLinksForPlace(placeId)).length;
  const avyCenters = avalancheBindingForPlace(placeId)?.centers.length ?? 0;
  const asrc = stationBindingForPlace(placeId)?.asrcTimelapse ? 1 : 0;
  return (
    stations +
    webcams +
    src.rec +
    src.avg +
    src.allLocations +
    src.balloon +
    snowMeas +
    snowStakes +
    avyCenters +
    asrc
  );
}

const PREFERRED_TOP_PLACE: Partial<Record<MountainStateCode, string>> = {
  ny: 'mount-marcy',
  nh: 'mount-washington',
};

function pickBetter(
  current: { place: CatalogPlace; score: number },
  next: { place: CatalogPlace; score: number },
  preferId?: string,
): { place: CatalogPlace; score: number } {
  if (next.score > current.score) return next;
  if (next.score < current.score) return current;
  if (preferId) {
    if (current.place.id === preferId) return current;
    if (next.place.id === preferId) return next;
  }
  return current.place.name.localeCompare(next.place.name) <= 0 ? current : next;
}

export type HubPlaceShortcut = {
  name: string;
  href: string;
  placeId: string;
  state: MountainStateCode;
  score: number;
};

/** One summit shortcut per catalog state (highest coverage; NY/NH ties use preferred ids). */
export async function hubPlaceShortcutsByState(): Promise<HubPlaceShortcut[]> {
  const best = new Map<MountainStateCode, { place: CatalogPlace; score: number }>();

  for (const place of await allMountainPlaces()) {
    if (place.isBase) continue;
    const score = await placeCoverageScore(place.id);
    const state = place.state;
    const prefer = PREFERRED_TOP_PLACE[state];
    const candidate = { place, score };
    const existing = best.get(state);
    best.set(state, existing ? pickBetter(existing, candidate, prefer) : candidate);
  }

  const states = await loadMountainStates();
  return states
    .map((state) => best.get(state.code))
    .filter((row): row is { place: CatalogPlace; score: number } => row !== undefined)
    .map(({ place, score }) => ({
      name: place.name,
      href: mountainWeatherPath(place.state, place.sectionId, place.id),
      placeId: place.id,
      state: place.state,
      score,
    }));
}