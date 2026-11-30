export const BACKCOUNTRY_API_SOURCES = ['ny-dec', 'at', 'usfs', 'pad-us'] as const;
export type BackcountryApiSourceId = (typeof BACKCOUNTRY_API_SOURCES)[number];

export const AT_ATTRIBUTION =
  'Trails & facilities: National Park Service Appalachian National Scenic Trail & Appalachian Trail Conservancy';
export const AT_CENTERLINE_URL =
  'https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/ANST_Centerline/FeatureServer';
export const AT_FACILITIES_URL =
  'https://services1.arcgis.com/fBc8EJBxQRMcHlei/arcgis/rest/services/ANST_Facilities/FeatureServer';
export const AT_INFO_URL = 'https://www.nps.gov/appa/index.htm';

export const USFS_ATTRIBUTION = 'Trails & recreation sites: USDA Forest Service';
export const USFS_TRAILS_URL =
  'https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_TrailNFSPublish_01/MapServer';
export const USFS_RECREATION_URL =
  'https://apps.fs.usda.gov/arcx/rest/services/EDW/EDW_RecInfraRecreationSites_02/MapServer';
export const USFS_INFO_URL = 'https://www.fs.usda.gov/';

export const PAD_US_ATTRIBUTION = 'Public land: USGS PAD-US 4.1';
export const PAD_US_URL =
  'https://edits.nationalmap.gov/arcgis/rest/services/PAD-US/PAD_US_4_1/MapServer';
export const PAD_US_INFO_URL = 'https://www.usgs.gov/programs/gap-analysis-project/science/protected-areas-database-united-states';

export function isBackcountryApiSource(value: string): value is BackcountryApiSourceId {
  return (BACKCOUNTRY_API_SOURCES as readonly string[]).includes(value);
}