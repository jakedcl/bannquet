export const BACKCOUNTRY_API_SOURCES = [
  'pad-us',
  'ny-dec',
  'nh',
  'vt',
  'at',
  'usfs',
] as const;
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

export const NH_GRANIT_ATTRIBUTION = 'Trails & facilities: NH GRANIT';
export const NH_GRANIT_URL =
  'https://nhgeodata.unh.edu/hosting/rest/services/Hosted/CSD_RecreationResources/FeatureServer';
export const NH_GRANIT_INFO_URL = 'https://www.granit.unh.edu/';
export const NH_DESC_ATTRIBUTION = 'Fire towers: NH DESC';
export const NH_DESC_FIRE_TOWERS_URL =
  'https://nhview.desc.nh.gov/hosting/rest/services/DESC/FIRE_TOWERS/MapServer';
export const NH_DESC_INFO_URL = 'https://www.desc.nh.gov/';

export const VT_ANR_ATTRIBUTION = 'Trails & facilities: VT ANR (VTANRGIS)';
export const VT_ANR_ATLAS_URL =
  'https://anrmaps.vermont.gov/arcgis/rest/services/map_services/MAP_ANR_ANRATLASFPR_WM_NOCACHE/MapServer';
export const VT_ANR_INFO_URL = 'https://anr.vermont.gov/maps-and-mapping/vt-anr-gis';

export function isBackcountryApiSource(value: string): value is BackcountryApiSourceId {
  return (BACKCOUNTRY_API_SOURCES as readonly string[]).includes(value);
}