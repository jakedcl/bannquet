export const FISHING_GIS_SOURCES = [
  'ny-dec',
  'vt',
  'nh',
  'ma',
  'pa',
  'ct',
  'nj',
  'ri',
  'me',
  'coops',
  'coops-harbor',
  'usgs-extra',
] as const;
export type FishingGisSourceId = (typeof FISHING_GIS_SOURCES)[number];
export type FishingState =
  | 'NY'
  | 'VT'
  | 'NH'
  | 'MA'
  | 'PA'
  | 'CT'
  | 'NJ'
  | 'RI'
  | 'ME'
  | 'DE'
  | 'MD'
  | 'DC'
  | 'VA';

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
  'coastal_access',
  'fish_consumption_advisory',
  'ocean_fishing_area',
  'artificial_reef',
  'tide_station',
  'harbor_met',
  'harbor_water_level',
  'usgs_flow',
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
  county?: string;
  town?: string;
  species?: string;
  accessLabel?: string;
  rampType?: string;
  state: FishingState;
  /**
   * Raw water-type / salinity field from the state GIS when one exists
   * (e.g. ME `TIDE_COMBO`, MA `COASTAL_ACCESS`, RI `Wat_Ttp`).
   */
  sourceWaterType?: string;
  /** Internal Bannquet page when one exists (board row, gauge, saltwater place). */
  bannquetHref?: string;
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
  ct: 'CT DEEP',
  nj: 'NJDEP / NJ Fish & Wildlife',
  ri: 'RI DEM',
  me: 'Maine GeoLibrary / MDIFW',
  coops: 'NOAA CO-OPS',
  'coops-harbor': 'NOAA CO-OPS (NY/NJ Harbor measured)',
  'usgs-extra': 'USGS Water Data',
} as const;

export const COOPS_TIDES_INFO_URL = 'https://tidesandcurrents.noaa.gov/';
export const USGS_WATER_DATA_INFO_URL = 'https://waterdata.usgs.gov/';

export const FISHING_BERKSHIRES_TEST_BBOX = '-73.05,42.35,-72.55,42.70';
export const FISHING_POCONOS_TEST_BBOX = '-75.30,40.95,-74.90,41.30';
export const FISHING_SPRING_CREEK_TEST_BBOX = '-77.95,40.75,-77.70,40.95';
export const FISHING_BATTENKILL_TEST_BBOX = '-73.75,42.95,-73.05,43.35';
export const FISHING_WHITE_MOUNTAINS_TEST_BBOX = '-71.4,44.0,-70.9,44.35';
export const FISHING_NORTH_JERSEY_TEST_BBOX = '-75.15,40.70,-74.65,41.15';
export const FISHING_SANDY_HOOK_TEST_BBOX = '-74.20,39.90,-73.90,40.20';
export const FISHING_FARMINGTON_TEST_BBOX = '-73.20,41.55,-72.70,41.95';
export const FISHING_RHODE_ISLAND_TEST_BBOX = '-71.90,41.30,-71.10,42.05';
export const FISHING_RANGELEY_TEST_BBOX = '-70.80,44.75,-70.30,45.15';
export const FISHING_MAINE_COAST_TEST_BBOX = '-70.40,43.70,-70.00,43.95';