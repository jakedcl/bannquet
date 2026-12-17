export const BACKCOUNTRY_API_SOURCES = [
  'pad-us',
  'ny-dec',
  'nh',
  'vt',
  'ma',
  'ct',
  'pa-dcnr',
  'at',
  'usfs',
  'community',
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
/** USGS ArcGIS Online mirror (edits.nationalmap.gov returns HTTP 522 in CI). */
export const PAD_US_URL =
  'https://services.arcgis.com/v01gqwM5QqNysAAi/arcgis/rest/services/Fee_Managers_PADUS/FeatureServer';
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

export const MA_MASSGIS_ATTRIBUTION =
  'Trails & facilities: MassGIS / MA DCR (Massachusetts Open Data License)';
export const MA_DCR_ARCS_URL =
  'https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/DCR_Roads_and_Trails_Arcs/FeatureServer';
export const MA_DCR_POINTS_URL =
  'https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/DCR_Roads_and_Trails_Pts/FeatureServer';
export const MA_OPEN_SPACE_URL =
  'https://arcgisserver.digital.mass.gov/arcgisserver/rest/services/AGOL/OpenSpaceLevProt/FeatureServer';
export const MA_DCR_INFO_URL = 'https://www.mass.gov/info-details/massgis-data-department-of-conservation-and-recreation-roads-trails';
export const MA_LICENSE_URL = 'https://www.mass.gov/info-details/massgis-data-downloads';

export { CT_PROTECTED_ATTRIBUTION, CT_PROTECTED_INFO_URL, CT_PROTECTED_OPEN_SPACE_URL } from './ct-protected';
export { PA_DCNR_ATTRIBUTION, PA_DCNR_FORESTS_URL, PA_DCNR_INFO_URL } from './pa-dcnr';

export function isBackcountryApiSource(value: string): value is BackcountryApiSourceId {
  return (BACKCOUNTRY_API_SOURCES as readonly string[]).includes(value);
}