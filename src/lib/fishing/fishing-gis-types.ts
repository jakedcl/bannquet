export const FISHING_GIS_SOURCES = ['ny-dec', 'vt', 'nh', 'ma', 'pa'] as const;
export type FishingGisSourceId = (typeof FISHING_GIS_SOURCES)[number];
export type FishingState = 'NY' | 'VT' | 'NH' | 'MA' | 'PA';

export const FISHING_GIS_KINDS = [
  'trout_stream',
  'special_regulation',
  'special_regulation_lake',
  'restricted_stream',
  'restricted_lake',
  'pfr_access',
  'streambank_fishing',
  'wild_trout',
  'boat_launch',
  'fishing_pier',
  'fishing_access',
  'dec_parking',
  'stocked_stream',
  'stocked_lake',
  'kids_pond',
  'family_fishing',
  'fishing_facility',
  'lake_guide',
  'stocked_water',
  'stocking_planned',
  'wild_trout_stream',
  'trout_reproduction',
  'best_fishing_stream',
  'best_fishing_lake',
] as const;

export type FishingGisKind = (typeof FISHING_GIS_KINDS)[number];

export type FishingGisProperties = {
  kind: FishingGisKind;
  name: string;
  source: FishingGisSourceId;
  href: string;
  objectId: string;
  water?: string;
  detail?: string;
  /** Longer official regulation text. Shown as "Regs (check current)" only when present. */
  regulation?: string;
  /** Where this came from and its date, e.g. "NH Fish & Game Freshwater Fishing Guide, 2026". */
  sourceNote?: string;
  /** Lake guide fill colour class. */
  lakeClass?: 'cold' | 'warm' | 'mixed';
  state: FishingState;
};

export type FishingGisLoadResult = {
  type: 'FeatureCollection';
  features: GeoJSON.Feature<GeoJSON.Geometry, FishingGisProperties>[];
  counts: Record<string, number>;
  /** Set by the API when a state host failed; the client keeps its last good data for that source. */
  degraded?: boolean;
  degradedReason?: string;
};

export const FISHING_STATE_ATTRIBUTION = {
  'ny-dec': 'NYSDEC',
  vt: 'VT ANR (VTANRGIS)',
  nh: 'NH GRANIT & NH Fish & Game',
  ma: 'MassWildlife / MassGIS',
  pa: 'PA Fish & Boat Commission (PASDA)',
} as const;

export const FISHING_BERKSHIRES_TEST_BBOX = '-73.05,42.35,-72.55,42.70';
export const FISHING_POCONOS_TEST_BBOX = '-75.30,40.95,-74.90,41.30';
export const FISHING_SPRING_CREEK_TEST_BBOX = '-77.95,40.75,-77.70,40.95';
export const FISHING_BATTENKILL_TEST_BBOX = '-73.75,42.95,-73.05,43.35';
export const FISHING_WHITE_MOUNTAINS_TEST_BBOX = '-71.4,44.0,-70.9,44.35';