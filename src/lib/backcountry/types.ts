export const BACKCOUNTRY_KINDS = [
  'trail',
  'shelter',
  'campsite',
  'firetower',
  'parking',
  'vista',
] as const;

export type BackcountryKind = (typeof BACKCOUNTRY_KINDS)[number];

/** Also delivered on the map; not in BACKCOUNTRY_KINDS pill legend. */
export type BackcountryBoundaryKind = 'park_boundary';

export type BackcountryFeatureProperties = {
  kind: BackcountryKind | BackcountryBoundaryKind;
  name: string;
  source: string;
  state: string;
  href: string;
  objectId: string;
};

export type BackcountrySourceId = 'ny-dec';