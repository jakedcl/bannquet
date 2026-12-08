export const OPENFREEMAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

export const ESRI_WORLD_PHYSICAL_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/{z}/{y}/{x}';

export const ESRI_WORLD_TOPO_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}';

/** Scanned USGS 7.5′ quads via Esri; native tiles through z15 (MapLibre overzooms above). */
export const USA_TOPO_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/USA_Topo_Maps/MapServer/tile/{z}/{y}/{x}';

export const ESRI_WORLD_PHYSICAL_MAX_ZOOM = 8;
export const ESRI_WORLD_TOPO_MAX_ZOOM = 11;
export const USA_TOPO_TILE_MAX_ZOOM = 15;

/** @deprecated Use USA_TOPO_TILES — kept for imports during migration. */
export const USGS_TOPO_TILES = USA_TOPO_TILES;

export const ESRI_WORLD_IMAGERY_TILES =
  'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';

/** Native detail through ~z19 in the Northeast; higher LODs upscale the same cache. */
export const ESRI_WORLD_IMAGERY_MAX_ZOOM = 19;

export const ESRI_WORLD_IMAGERY_ATTRIBUTION =
  'Imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community';

/** @deprecated Use ESRI_WORLD_IMAGERY_TILES. */
export const USGS_IMAGERY_TILES = ESRI_WORLD_IMAGERY_TILES;

import { NY_DEC_ATTRIBUTION } from '../backcountry/ny-dec';
import {
  AT_ATTRIBUTION,
  MA_MASSGIS_ATTRIBUTION,
  NH_DESC_ATTRIBUTION,
  NH_GRANIT_ATTRIBUTION,
  PAD_US_ATTRIBUTION,
  USFS_ATTRIBUTION,
  VT_ANR_ATTRIBUTION,
} from '../backcountry/sources';
import { DEPTH_ATTRIBUTION_LINE } from './map-depth';
import { NY_DEC_FISHING_ATTRIBUTION } from '../fishing/ny-dec-types';
import { FISHING_STATE_ATTRIBUTION } from '../fishing/fishing-gis-types';

export const BACKCOUNTRY_DATA_ATTRIBUTION = [
  NY_DEC_ATTRIBUTION,
  NH_GRANIT_ATTRIBUTION,
  NH_DESC_ATTRIBUTION,
  VT_ANR_ATTRIBUTION,
  MA_MASSGIS_ATTRIBUTION,
  AT_ATTRIBUTION,
  USFS_ATTRIBUTION,
  PAD_US_ATTRIBUTION,
].join('. ');

export const MAP_LOADING_BACKGROUND = '#d4cfc4';

export const TERRARIUM_TILES =
  'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';

/** West, south, east, north — USGS National Map rasters are only meaningful over the U.S. */
export const USGS_TILE_BOUNDS: [number, number, number, number] = [-170, 18, -64, 72];

/** Proxied in the browser so Terrarium can be cached and CORS stays simple. */
export const TERRAIN_TILE_PATH = '/api/terrain/{z}/{x}/{y}';

export const MAP_CENTER = { lng: -73.95, lat: 44.15 };

/** Default /map landing: NY, New England, and the nearby Mid-Atlantic (west, south, east, north). */
export const NORTHEAST_VIEW_BOUNDS: [number, number, number, number] = [-76.5, 40.2, -69.8, 45.85];

export function pointInUsgsBounds(lng: number, lat: number): boolean {
  const [west, south, east, north] = USGS_TILE_BOUNDS;
  return lng >= west && lng <= east && lat >= south && lat <= north;
}

/** Map credit for the point the view is centered on (USGS raster vs OpenFreeMap fallback). */
export function mapCreditLine(
  basemap: BasemapId,
  center: { lng: number; lat: number },
  opts?: { terrain3d?: boolean },
): string {
  const inUs = pointInUsgsBounds(center.lng, center.lat);
  let line: string;
  if (basemap === 'fishing') {
    line = `${BASEMAP_ATTRIBUTION.fishing} | ${OPENFREEMAP_ATTRIBUTION}. ${DEPTH_ATTRIBUTION_LINE}. ${NY_DEC_FISHING_ATTRIBUTION}. ${FISHING_STATE_ATTRIBUTION.vt}. ${FISHING_STATE_ATTRIBUTION.nh}`;
  } else if (basemap === 'backcountry') {
    line = `${BASEMAP_ATTRIBUTION.backcountry} | ${OPENFREEMAP_ATTRIBUTION}. ${BACKCOUNTRY_DATA_ATTRIBUTION}`;
  } else if (basemap === 'topo') {
    line = `${BASEMAP_ATTRIBUTION.topo} | ${OPENFREEMAP_ATTRIBUTION}`;
  } else if (basemap === 'satellite') {
    line = `${BASEMAP_ATTRIBUTION.satellite} | ${OPENFREEMAP_ATTRIBUTION}`;
  } else if (!inUs) {
    line = `${ESRI_WORLD_IMAGERY_ATTRIBUTION}. ${ESRI_USA_TOPO_ATTRIBUTION}. Contours: AWS Terrain Tiles (Terrarium). ${OPENFREEMAP_ATTRIBUTION}`;
  } else {
    line = BASEMAP_ATTRIBUTION.hybrid;
  }
  if (opts?.terrain3d) line = `${line}. ${TERRAIN_ATTRIBUTION}`;
  return line;
}

export const BASEMAPS = ['satellite', 'topo', 'hybrid', 'fishing', 'backcountry'] as const;
export type BasemapId = (typeof BASEMAPS)[number];

/** Group / preview map keeps the three outdoor basemaps; /map adds Fishing. */
export const GROUP_MAP_BASEMAPS = ['satellite', 'topo', 'hybrid'] as const satisfies readonly BasemapId[];

export const BASEMAP_LABELS: Record<BasemapId, string> = {
  satellite: 'Satellite',
  topo: 'Topo',
  hybrid: 'Hybrid',
  fishing: 'Fishing',
  backcountry: 'Backcountry',
};

export const OPENFREEMAP_ATTRIBUTION = 'Map: OpenFreeMap and OpenStreetMap contributors';

export const ESRI_WORLD_PHYSICAL_ATTRIBUTION =
  'World relief: Esri, U.S. National Park Service (Natural Earth)';

export const ESRI_WORLD_TOPO_ATTRIBUTION =
  'Topo (medium scales): Esri, USGS, Garmin, HERE, Intermap, and other contributors';

export const ESRI_USA_TOPO_ATTRIBUTION =
  'Topo (U.S. quads): Esri, U.S. Geological Survey, National Geographic, i-cubed';

export const TOPO_BASEMAP_ATTRIBUTION = `${ESRI_WORLD_PHYSICAL_ATTRIBUTION}. ${ESRI_WORLD_TOPO_ATTRIBUTION}. ${ESRI_USA_TOPO_ATTRIBUTION}`;

export const BASEMAP_ATTRIBUTION: Record<BasemapId, string> = {
  satellite: ESRI_WORLD_IMAGERY_ATTRIBUTION,
  topo: TOPO_BASEMAP_ATTRIBUTION,
  fishing: TOPO_BASEMAP_ATTRIBUTION,
  backcountry: TOPO_BASEMAP_ATTRIBUTION,
  hybrid:
    `${ESRI_WORLD_IMAGERY_ATTRIBUTION}. ${ESRI_USA_TOPO_ATTRIBUTION}. Contours: AWS Terrain Tiles (Terrarium). Trails and labels: OpenFreeMap and OpenStreetMap contributors`,
};

export const TERRAIN_ATTRIBUTION = 'Terrain: AWS Terrain Tiles (Terrarium)';

/**
 * Optional keyed backups — not wired yet. Pass a URL from env when adding Esri / Thunderforest.
 * @see https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer
 */
export const OPTIONAL_RASTER_BACKUPS = {
  esriWorldImagery:
    'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  /** Set to `https://tile.thunderforest.com/outdoors/{z}/{x}/{y}.png?apikey=…` when a key exists. */
  thunderforestOutdoors: null as string | null,
} as const;

/** Pins that are not an activity. Kept off the old green. */
export const NEUTRAL_PIN_COLOR = '#444444';

export function isBasemap(value: string): value is BasemapId {
  return (BASEMAPS as readonly string[]).includes(value);
}

/** Older clients may still have `standard` in localStorage — map it to topo. */
export function normalizeBasemap(value: string | null | undefined): BasemapId | null {
  if (!value) return null;
  if (value === 'standard') return 'topo';
  if (value === 'depth') return 'fishing';
  return isBasemap(value) ? value : null;
}

const CLUSTER_KIND_ORDER = ['route', 'pin', 'photo'] as const;

const CLUSTER_KIND_LABEL: Record<(typeof CLUSTER_KIND_ORDER)[number], readonly [string, string]> = {
  route: ['route', 'routes'],
  pin: ['pin', 'pins'],
  photo: ['photo', 'photos'],
};

function isClusterKind(kind: string): kind is (typeof CLUSTER_KIND_ORDER)[number] {
  return (CLUSTER_KIND_ORDER as readonly string[]).includes(kind);
}

/** Cluster popup title. Known marker types are counted separately. */
export function clusterHeading(kinds: readonly string[]): string {
  const counts = new Map<string, number>();
  for (const kind of kinds) {
    const key = isClusterKind(kind) ? kind : 'item';
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const parts: string[] = [];
  for (const kind of CLUSTER_KIND_ORDER) {
    const count = counts.get(kind) ?? 0;
    if (count === 0) continue;
    const [one, many] = CLUSTER_KIND_LABEL[kind];
    parts.push(`${count} ${count === 1 ? one : many}`);
  }
  const items = counts.get('item') ?? 0;
  if (items > 0) parts.push(items === 1 ? '1 item' : `${items} items`);
  if (parts.length === 0) return '0 items here';
  if (parts.length === 1 && items === kinds.length) {
    return items === 1 ? '1 item here' : `${items} items here`;
  }
  return parts.join(', ');
}