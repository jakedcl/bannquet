/**
 * Builds the one-record-per-mountain list (config/mountains.json) from the weather places and the
 * peak lists, and finds each mountain's Peak Finder label. Pure: the build script reads the files
 * and writes the output. Rules are here so the report and the tests use the same ones.
 */

/** A place and a list peak this close are the same summit. */
export const SAME_SUMMIT_METERS = 800;
/** Further apart than that, they still match when the names agree (Peekamoose's place pin sits 1.5 km off). */
export const SAME_NAME_METERS = 2500;
/** A Peak Finder label of any name this close to a mountain is its label. */
export const PEAK_FINDER_METERS = 300;

export type MatchPlace = { id: string; name: string; state: string; lat: number; lng: number; elevationFt: number | null; isBase: boolean };
export type MatchPeak = { slug: string; name: string; listId: string; lat: number; lng: number; elevationFt: number };
export type FinderPeak = { name: string; lat: number; lng: number; elevationM: number };

export type Mountain = {
  id: string;
  name: string;
  state: string;
  lat: number;
  lng: number;
  elevationFt: number;
  /** The weather place for this summit, if there is one. */
  place: string | null;
  /** Peak list entries (slugs in config/challenges) for this summit. */
  peaks: string[];
  /** The nearest Peak Finder label, as Peak Finder spells it. */
  peakFinderName: string | null;
};

export type PlacePeakMatch = { place: MatchPlace; peak: MatchPeak; meters: number; byName: boolean };

export const LIST_STATE: Record<string, string> = { adk46: 'NY', cat3500: 'NY', nh48: 'NH', vt4000: 'VT', me4000: 'ME' };

export function metersBetween(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = Math.PI / 180;
  const x = (bLng - aLng) * rad * Math.cos(((aLat + bLat) / 2) * rad);
  const y = (bLat - aLat) * rad;
  return 6_371_000 * Math.hypot(x, y);
}

const FILLER = new Set(['mount', 'mountain', 'mt', 'peak', 'the', 'of']);

/** The words that name a summit, without "Mount", "Mountain", "Peak" and the like. */
export function nameWords(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z ]/g, ' ')
    .split(/\s+/)
    .filter((word) => word && !FILLER.has(word));
}

function namesAgree(a: string, b: string): boolean {
  const words = new Set(nameWords(a));
  return nameWords(b).some((word) => words.has(word));
}

/** Each summit place (not a base: towns, notches, parks) paired with its nearest list peak, when they are one summit. */
export function matchPlacesToPeaks(places: MatchPlace[], peaks: MatchPeak[]): PlacePeakMatch[] {
  const matches: PlacePeakMatch[] = [];
  const taken = new Set<string>();
  for (const place of places) {
    if (place.isBase) continue;
    let best: MatchPeak | null = null;
    let bestMeters = Infinity;
    for (const peak of peaks) {
      if (taken.has(peak.slug)) continue;
      const meters = metersBetween(place.lat, place.lng, peak.lat, peak.lng);
      if (meters < bestMeters) {
        best = peak;
        bestMeters = meters;
      }
    }
    if (!best) continue;
    const byName = bestMeters > SAME_SUMMIT_METERS && namesAgree(place.name, best.name);
    if (bestMeters <= SAME_SUMMIT_METERS || (bestMeters <= SAME_NAME_METERS && byName)) {
      matches.push({ place, peak: best, meters: Math.round(bestMeters), byName });
      taken.add(best.slug);
    }
  }
  return matches;
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * True when every word of a Peak Finder label is in the mountain's name: "Hamlin Peak" names "Katahdin, Hamlin Peak",
 * but "South Brother" does not name "North Brother" and "North Bearpen Mountain" does not name "Bearpen Mountain".
 */
export function labelNamesSummit(label: string, mountainName: string): boolean {
  const words = new Set(nameWords(mountainName));
  const labelWords = nameWords(label);
  return labelWords.length > 0 && labelWords.every((word) => words.has(word));
}

/** A Peak Finder label with the mountain's own name may sit this far off (it marks the same summit). */
export const PEAK_FINDER_NAME_METERS = 1500;

export type FinderLabel = { peak: FinderPeak; meters: number; sameName: boolean };

/**
 * The Peak Finder label for a summit: the nearest one that shares a name word within
 * PEAK_FINDER_NAME_METERS, else the nearest of any name within PEAK_FINDER_METERS ("Baxter Peak" for Katahdin).
 */
export function finderLabelFor(lat: number, lng: number, name: string, finder: FinderPeak[]): FinderLabel | null {
  let named: FinderLabel | null = null;
  let any: FinderLabel | null = null;
  for (const peak of finder) {
    if (Math.abs(peak.lat - lat) > 0.02 || Math.abs(peak.lng - lng) > 0.03) continue;
    const meters = Math.round(metersBetween(lat, lng, peak.lat, peak.lng));
    if (meters <= PEAK_FINDER_NAME_METERS && labelNamesSummit(peak.name, name) && (!named || meters < named.meters)) named = { peak, meters, sameName: true };
    if (meters <= PEAK_FINDER_METERS && (!any || meters < any.meters)) any = { peak, meters, sameName: false };
  }
  return named ?? any;
}

/**
 * One mountain per summit: every list peak, plus every summit place that is not on a list. When a place and a
 * peak are the same summit, the peak list's name, point and elevation win (they are the vetted summit values)
 * and the place keeps its own id, so weather links do not change.
 */
export function buildMountains(places: MatchPlace[], peaks: MatchPeak[], finder: FinderPeak[]): Mountain[] {
  const matches = matchPlacesToPeaks(places, peaks);
  const placeForPeak = new Map(matches.map((match) => [match.peak.slug, match.place]));
  const matchedPlaces = new Set(matches.map((match) => match.place.id));
  const draft: Array<Omit<Mountain, 'id' | 'peakFinderName'> & { base: string }> = [];

  for (const peak of peaks) {
    const place = placeForPeak.get(peak.slug);
    draft.push({
      base: place ? place.id : slugify(peak.name),
      name: peak.name,
      state: LIST_STATE[peak.listId] ?? place?.state.toUpperCase() ?? '',
      lat: peak.lat,
      lng: peak.lng,
      elevationFt: peak.elevationFt,
      place: place?.id ?? null,
      peaks: [peak.slug],
    });
  }
  for (const place of places) {
    if (place.isBase || matchedPlaces.has(place.id) || place.elevationFt === null) continue;
    draft.push({ base: place.id, name: place.name, state: place.state.toUpperCase(), lat: place.lat, lng: place.lng, elevationFt: place.elevationFt, place: place.id, peaks: [] });
  }

  const counts = new Map<string, number>();
  for (const row of draft) counts.set(row.base, (counts.get(row.base) ?? 0) + 1);
  return draft
    .map(({ base, ...row }) => ({
      id: (counts.get(base) ?? 0) > 1 && !row.place ? `${base}-${row.state.toLowerCase()}` : base,
      ...row,
      peakFinderName: finderLabelFor(row.lat, row.lng, row.name, finder)?.peak.name ?? null,
    }))
    .sort((a, b) => a.state.localeCompare(b.state) || b.elevationFt - a.elevationFt || a.id.localeCompare(b.id));
}
