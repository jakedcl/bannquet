import mountainsFile from '../../config/mountains.json';

/**
 * One record per summit, tying a weather place, peak list entries and a Peak Finder label to the same mountain.
 * Built by scripts/mountains/build-mountains.ts; review notes in docs/internal/mountains-report.md.
 */
export type MountainRecord = {
  id: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  elevationFt: number;
  place: string | null;
  peaks: string[];
  peakFinderName: string | null;
};

const MOUNTAINS: MountainRecord[] = mountainsFile.mountains.map(({ lon, ...m }) => ({ ...m, lng: lon }));
const BY_PLACE = new Map(MOUNTAINS.filter((m) => m.place).map((m) => [m.place as string, m]));
const BY_PEAK = new Map(MOUNTAINS.flatMap((m) => m.peaks.map((slug) => [slug, m] as const)));

export function allMountains(): MountainRecord[] {
  return MOUNTAINS;
}

/** The mountain a weather place (places.json id) stands on, or null for bases such as towns and notches. */
export function mountainForPlace(placeId: string): MountainRecord | null {
  return BY_PLACE.get(placeId) ?? null;
}

/** The mountain a peak list entry (config/challenges slug) is. */
export function mountainForPeak(peakSlug: string): MountainRecord | null {
  return BY_PEAK.get(peakSlug) ?? null;
}
