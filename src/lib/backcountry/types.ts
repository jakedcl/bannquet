export const BACKCOUNTRY_KINDS = [
  'trail',
  'at_trail',
  'shelter',
  'hut',
  'campsite',
  'firetower',
  'trailhead',
  'parking',
  'vista',
  'water_source',
] as const;

export type BackcountryKind = (typeof BACKCOUNTRY_KINDS)[number];

/** Also delivered on the map; not in BACKCOUNTRY_KINDS pill legend. */
export type BackcountryBoundaryKind = 'park_boundary';
export type BackcountryFillKind = 'public_land';

export type BackcountryFeatureProperties = {
  kind: BackcountryKind | BackcountryBoundaryKind | BackcountryFillKind;
  name: string;
  source: string;
  state: string;
  href: string;
  objectId: string;
  /** Member pin kept when an official feature wins dedupe at the same spot. */
  communityPinId?: string;
  communityWho?: string;
  communityHref?: string;
  communityThumb?: string;
};

export type BackcountryDataSourceId = 'ny-dec' | 'at' | 'usfs' | 'pad-us' | 'nh' | 'vt' | 'ma' | 'community';