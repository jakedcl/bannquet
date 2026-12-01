import type { FishingGisKind, FishingGisLoadResult, FishingGisProperties } from './fishing-gis-types';

export type NyDecFishingKind = Extract<
  FishingGisKind,
  'trout_stream' | 'special_regulation' | 'pfr_access' | 'boat_launch' | 'fishing_pier' | 'dec_parking'
>;

export type NyDecFishingProperties = FishingGisProperties & { source: 'ny-dec'; state: 'NY' };
export type NyDecFishingLoadResult = FishingGisLoadResult;

export const NY_DEC_FISHING_ATTRIBUTION = 'Fishing layers: NYSDEC';
export const NY_DEC_FISHING_INFO_URL = 'https://www.dec.ny.gov/outdoor/fishing.html';

export const NY_DEC_WATER_ACTIVITIES_URL =
  'https://gisservices.dec.ny.gov/arcgis/rest/services/dil/dil_water_activities/MapServer';

export const FISHING_AUSABLE_TEST_BBOX = '-74.05,44.15,-73.65,44.45';
export const FISHING_CATSKILLS_TEST_BBOX = '-75.05,41.85,-74.0,42.25';