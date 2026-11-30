export const NY_DEC_FISHING_KINDS = [
  'trout_stream',
  'special_regulation',
  'pfr_access',
  'boat_launch',
  'fishing_pier',
  'dec_parking',
] as const;

export type NyDecFishingKind = (typeof NY_DEC_FISHING_KINDS)[number];

export type NyDecFishingProperties = {
  kind: NyDecFishingKind;
  name: string;
  source: 'ny-dec';
  href: string;
  objectId: string;
  water?: string;
};

export type NyDecFishingLoadResult = {
  type: 'FeatureCollection';
  features: GeoJSON.Feature<GeoJSON.Geometry, NyDecFishingProperties>[];
  counts: Record<string, number>;
};

export const NY_DEC_FISHING_ATTRIBUTION = 'Fishing layers: NYSDEC';
export const NY_DEC_FISHING_INFO_URL = 'https://www.dec.ny.gov/outdoor/fishing.html';

export const NY_DEC_WATER_ACTIVITIES_URL =
  'https://gisservices.dec.ny.gov/arcgis/rest/services/dil/dil_water_activities/MapServer';

/** West Branch Ausable (Wilmington / Keene area). */
export const FISHING_AUSABLE_TEST_BBOX = '-74.05,44.15,-73.65,44.45';

/** Catskills Beaverkill / Esopus region. */
export const FISHING_CATSKILLS_TEST_BBOX = '-75.05,41.85,-74.0,42.25';