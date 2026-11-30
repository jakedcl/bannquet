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
};

export type BackcountryDataSourceId = 'ny-dec' | 'at' | 'usfs' | 'pad-us' | 'nh' | 'vt' | 'ma';