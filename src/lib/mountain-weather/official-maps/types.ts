/** Hub group labels shown on /weather/maps and filtered snow panels. */
export type OfficialMapGroupId =
  | 'snow-winter'
  | 'forecast'
  | 'satellite-radar'
  | 'rivers-ice'
  | 'outlooks'
  | 'space-weather';

export type OfficialMapKind =
  | 'official-forecast-graphic'
  | 'observed-analysis'
  | 'satellite-imagery'
  | 'modeled'
  | 'outlook';

export type OfficialMapCatalogEntry = {
  id: string;
  label: string;
  group: OfficialMapGroupId;
  operator: string;
  kind: OfficialMapKind;
  pageUrl: string;
  /** Static image URL, or filled by a resolver at read time. */
  imageUrl: string;
  offices?: string[];
  snowHub?: boolean;
  snowTab?: boolean;
  mapsHub?: boolean;
  /** If set, try these URLs and pick the newest Last-Modified. */
  imageUrlCandidates?: string[];
};

export type ResolvedOfficialMap = {
  id: string;
  label: string;
  group: OfficialMapGroupId;
  operator: string;
  kind: OfficialMapKind;
  kindLabel: string;
  pageUrl: string;
  imageUrl: string;
  lastModified: string | null;
  lastModifiedEt: string | null;
  stale: boolean;
  veryOld: boolean;
  httpOk: boolean;
  offices: string[];
};

export type OfficialMapsBundle = {
  byGroup: Record<OfficialMapGroupId, ResolvedOfficialMap[]>;
  failedIds: string[];
  resolvedAt: string;
};

export const OFFICIAL_MAP_GROUP_TITLES: Record<OfficialMapGroupId, string> = {
  'snow-winter': 'Snow and winter',
  forecast: 'Forecast',
  'satellite-radar': 'Satellite and radar',
  'rivers-ice': 'Rivers and ice',
  outlooks: 'Outlooks',
  'space-weather': 'Space weather',
};

export const OFFICIAL_MAP_KIND_LABELS: Record<OfficialMapKind, string> = {
  'official-forecast-graphic': 'Official forecast graphic',
  'observed-analysis': 'Observed analysis',
  'satellite-imagery': 'Satellite imagery',
  modeled: 'Modeled',
  outlook: 'Outlook',
};

export const OLD_GRAPHIC_DAYS = 90;