export const STATE_CODES = ['ny', 'vt', 'nh', 'me', 'ma', 'nj'] as const;
export type MountainStateCode = (typeof STATE_CODES)[number];

export const STATE_SLUGS: Record<MountainStateCode, string> = {
  ny: 'new-york',
  vt: 'vermont',
  nh: 'new-hampshire',
  me: 'maine',
  ma: 'massachusetts',
  nj: 'new-jersey',
};

const SLUG_TO_CODE = Object.fromEntries(
  Object.entries(STATE_SLUGS).map(([code, slug]) => [slug, code as MountainStateCode]),
) as Record<string, MountainStateCode>;

const LEGACY_CODES = new Set<string>(STATE_CODES);

/** Canonical URL slug for a state (full name, hyphenated). */
export function mountainStateSlug(code: MountainStateCode): string {
  return STATE_SLUGS[code];
}

export function resolveMountainStateSlug(segment: string): MountainStateCode | null {
  if (LEGACY_CODES.has(segment)) return segment as MountainStateCode;
  return SLUG_TO_CODE[segment] ?? null;
}

export function isMountainStateSlug(segment: string): boolean {
  return resolveMountainStateSlug(segment) !== null;
}

/**
 * Places taken off the list, and the place that took over: the merged or swapped-in one, else the nearest
 * still listed. Their old links redirect, and catalog sync removes their rows from the directory and search.
 */
export const RETIRED_PLACE_IDS: Record<string, string> = {
  'franconia-notch': 'cannon-mountain',
  'jay-village': 'jay-peak',
  'bar-harbor': 'cadillac-mountain',
  'haystack-mountain': 'mount-snow',
  'mount-worcester': 'mount-hunger',
  // Colvin keeps a list-peak page; it is only off the curated list.
  'mount-colvin': 'adk46_colvin',
  'fishing-brook-range': 'blue-mountain',
  'blue-ridge-mountain': 'pharaoh-mountain',
  'debar-mountain': 'st-regis-mountain',
  'pillsbury-mountain': 'snowy-mountain',
  'signal-mountain': 'mount-hunger',
  'monadnock-mountain': 'mount-pisgah',
  'dorset-mountain': 'bromley-mountain',
  'bald-mountain': 'mount-snow',
  'deboullie-mountain': 'katahdin',
  'mars-hill-mountain': 'katahdin',
  'katahdin-woods-and-waters': 'katahdin',
};

export const PLACE_ID_ALIASES: Record<string, string> = {
  ...RETIRED_PLACE_IDS,
  'mt-marcy': 'mount-marcy',
  'mt-mansfield': 'mount-mansfield',
  'mt-washington': 'mount-washington',
  'mt-lafayette': 'mount-lafayette',
};

export function canonicalPlaceId(id: string): string {
  return PLACE_ID_ALIASES[id] ?? id;
}

/** Canonical href for a catalog place detail page. */
export function placeHref(placeId: string): string {
  return `/places/${canonicalPlaceId(placeId)}`;
}

export function mountainWeatherPath(
  stateCode: MountainStateCode,
  sectionId?: string,
  placeId?: string,
): string {
  if (placeId) return placeHref(placeId);
  return `/peaks?state=${stateCode}`;
}

