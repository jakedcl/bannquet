import type { CircleLayerSpecification, RasterLayerSpecification, SymbolLayerSpecification } from 'maplibre-gl';
import type { Map as MlMap } from 'maplibre-gl';
import { exploreMemberOverlayBeforeId, restackFishingMarkersAboveBasemapDecor } from '@/lib/maps/map-overlay-stack';

export const DEPTH_MIN_ZOOM = 8;

export const NOAA_CHART_ATTRIBUTION =
  'Charts: NOAA Office of Coast Survey. Not for navigation.';
export const NH_LAKE_DEPTH_ATTRIBUTION = 'Lake depths: NH DES / NH GRANIT';
export const VT_BATHY_ATTRIBUTION = 'Lake depths (VT): NOAA, VCGI, VT ANR, VT DEC';

export const DEPTH_ATTRIBUTION_LINE = `${NOAA_CHART_ATTRIBUTION}. ${NH_LAKE_DEPTH_ATTRIBUTION}. ${VT_BATHY_ATTRIBUTION}`;

/** Verified landing pages for the on-map Depth note (curl 200). */
export const DEPTH_NOTE_LINKS = {
  noaa: 'https://nauticalcharts.noaa.gov/data/gis-data-and-services.html',
  nh: 'https://granit.unh.edu/data/lake-bathymetry',
  vt: 'https://www.arcgis.com/home/item.html?id=d78e581061df41ff848bf46c920607ac',
} as const;

/** NOAA Maritime Chart Service — layer 2 is depths/currents only (skip land-heavy groups 0–1). */
export const NOAA_WMS_DEPTH_LAYERS = '2';

const NOAA_WMS_UPSTREAM =
  'https://gis.charttools.noaa.gov/arcgis/rest/services/MCS/NOAAChartDisplay/MapServer/exts/MaritimeChartService/WMSServer';

const NH_EXPORT_UPSTREAM =
  'https://granit24a.sr.unh.edu/nhgeodata/rest/services/EDP/Bathymetry_Lakes/MapServer/export';

export const VCGI_BATHY_TILES =
  'https://tiles.arcgis.com/tiles/BkFxaEFNwHqX3tAw/arcgis/rest/services/VECTOR_VCGI_BATHYMETRY_WM_v1/VectorTileServer/tile/{z}/{y}/{x}.pbf';

export const DEPTH_NOAA_SOURCE = 'bannquet-depth-noaa';
export const DEPTH_NH_LINES_SOURCE = 'bannquet-depth-nh-lines';
export const DEPTH_NH_FILLS_SOURCE = 'bannquet-depth-nh-fills';
export const DEPTH_VT_SOURCE = 'bannquet-depth-vt';

export const DEPTH_NOAA_LAYER = 'bannquet-depth-noaa';
export const DEPTH_NH_LINES_LAYER = 'bannquet-depth-nh-lines';
export const DEPTH_NH_FILLS_LAYER = 'bannquet-depth-nh-fills';
export const DEPTH_VT_POINTS = 'bannquet-depth-vt-points';
export const DEPTH_VT_LABELS = 'bannquet-depth-vt-labels';

export const DEPTH_LAYER_IDS = new Set([
  DEPTH_NOAA_LAYER,
  DEPTH_NH_LINES_LAYER,
  DEPTH_NH_FILLS_LAYER,
  DEPTH_VT_POINTS,
  DEPTH_VT_LABELS,
]);

const DEPTH_POINT = '#1a6b8a';
const DEPTH_LABEL = '#1a1714';

export function depthNoaaWmsUpstream(): string {
  return NOAA_WMS_UPSTREAM;
}

export function depthNhExportUpstream(): string {
  return NH_EXPORT_UPSTREAM;
}

export function depthNoaaTileUrl(origin: string): string {
  const q = [
    'SERVICE=WMS',
    'VERSION=1.3.0',
    'REQUEST=GetMap',
    'FORMAT=image%2Fpng',
    'TRANSPARENT=true',
    `LAYERS=${NOAA_WMS_DEPTH_LAYERS}`,
    'CRS=EPSG%3A3857',
    'STYLES=',
    'WIDTH=256',
    'HEIGHT=256',
    'BBOX={bbox-epsg-3857}',
  ].join('&');
  return `${origin}/api/depth/noaa?${q}`;
}

export function depthNhLakeLinesTileUrl(origin: string): string {
  const q = [
    'f=image',
    'transparent=true',
    'bboxSR=3857',
    'imageSR=3857',
    'size=256,256',
    'layers=show:0',
    'bbox={bbox-epsg-3857}',
  ].join('&');
  return `${origin}/api/depth/nh-lakes?${q}`;
}

export function depthNhLakeFillsTileUrl(origin: string): string {
  const q = [
    'f=image',
    'transparent=true',
    'bboxSR=3857',
    'imageSR=3857',
    'size=256,256',
    'layers=show:1',
    'bbox={bbox-epsg-3857}',
  ].join('&');
  return `${origin}/api/depth/nh-lakes?${q}`;
}

/** @deprecated — use depthNhLakeLinesTileUrl */
export function depthNhLakeTileUrl(origin: string): string {
  return depthNhLakeLinesTileUrl(origin);
}

export function parseDepthBbox(raw: string | null): string | null {
  if (!raw) return null;
  const parts = raw.split(',').map((part) => Number(part.trim()));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n))) return null;
  const [west, south, east, north] = parts;
  if (west >= east || south >= north) return null;
  if (Math.abs(east - west) > 600_000 || Math.abs(north - south) > 600_000) return null;
  return parts.join(',');
}

function rasterLayer(id: string, source: string, opacity: number): RasterLayerSpecification {
  return {
    id,
    type: 'raster',
    source,
    minzoom: DEPTH_MIN_ZOOM,
    paint: {
      'raster-opacity': opacity,
      'raster-fade-duration': 150,
    },
  };
}

function vtPointLayer(): CircleLayerSpecification {
  return {
    id: DEPTH_VT_POINTS,
    type: 'circle',
    source: DEPTH_VT_SOURCE,
    'source-layer': 'WaterHydro_Bathymetry_WGS84_LblDensity',
    minzoom: DEPTH_MIN_ZOOM,
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 1.2, 12, 3, 15, 4],
      'circle-color': DEPTH_POINT,
      'circle-opacity': 0.85,
      'circle-stroke-width': 1,
      'circle-stroke-color': '#f4efe6',
    },
  };
}

function vtLabelLayer(): SymbolLayerSpecification {
  return {
    id: DEPTH_VT_LABELS,
    type: 'symbol',
    source: DEPTH_VT_SOURCE,
    'source-layer': 'WaterHydro_Bathymetry_WGS84_LblDensity - Labels',
    minzoom: 12,
    layout: {
      'text-field': ['coalesce', ['get', '_name'], ['get', '_name1'], ''],
      'text-size': 11,
      'text-font': ['Noto Sans Regular'],
      'text-optional': true,
    },
    paint: {
      'text-color': DEPTH_LABEL,
      'text-halo-color': '#f4efe6',
      'text-halo-width': 1.25,
    },
  };
}

function overlayBeforeId(map: MlMap): string | undefined {
  return exploreMemberOverlayBeforeId(map);
}

function removeDepthBasemapLayers(map: MlMap): void {
  for (const id of DEPTH_LAYER_IDS) {
    if (map.getLayer(id)) map.removeLayer(id);
  }
  for (const id of [DEPTH_NOAA_SOURCE, DEPTH_NH_LINES_SOURCE, DEPTH_NH_FILLS_SOURCE, DEPTH_VT_SOURCE]) {
    if (map.getSource(id)) map.removeSource(id);
  }
}

/** Water-only depth sources on the Depth basemap (Esri topo stack must already be below). */
export function syncDepthBasemapLayers(map: MlMap, active: boolean, origin: string): void {
  if (!active) {
    removeDepthBasemapLayers(map);
    return;
  }

  const before = overlayBeforeId(map);

  if (!map.getSource(DEPTH_NOAA_SOURCE)) {
    map.addSource(DEPTH_NOAA_SOURCE, {
      type: 'raster',
      tiles: [depthNoaaTileUrl(origin)],
      tileSize: 256,
      scheme: 'xyz',
      maxzoom: 18,
    });
  }
  if (!map.getSource(DEPTH_NH_LINES_SOURCE)) {
    map.addSource(DEPTH_NH_LINES_SOURCE, {
      type: 'raster',
      tiles: [depthNhLakeLinesTileUrl(origin)],
      tileSize: 256,
      scheme: 'xyz',
      maxzoom: 18,
    });
  }
  if (!map.getSource(DEPTH_NH_FILLS_SOURCE)) {
    map.addSource(DEPTH_NH_FILLS_SOURCE, {
      type: 'raster',
      tiles: [depthNhLakeFillsTileUrl(origin)],
      tileSize: 256,
      scheme: 'xyz',
      maxzoom: 18,
    });
  }
  if (!map.getSource(DEPTH_VT_SOURCE)) {
    map.addSource(DEPTH_VT_SOURCE, {
      type: 'vector',
      tiles: [VCGI_BATHY_TILES],
      maxzoom: 16,
      minzoom: 0,
      bounds: [-73.4738, 42.8671, -71.6395, 45.0836],
    });
  }

  const add = (layer: RasterLayerSpecification | CircleLayerSpecification | SymbolLayerSpecification) => {
    if (map.getLayer(layer.id)) return;
    map.addLayer(layer, before);
  };

  add(rasterLayer(DEPTH_NOAA_LAYER, DEPTH_NOAA_SOURCE, 0.95));
  add(rasterLayer(DEPTH_NH_LINES_LAYER, DEPTH_NH_LINES_SOURCE, 0.95));
  add(rasterLayer(DEPTH_NH_FILLS_LAYER, DEPTH_NH_FILLS_SOURCE, 0.35));
  add(vtPointLayer());
  add(vtLabelLayer());

  for (const id of DEPTH_LAYER_IDS) {
    if (!map.getLayer(id)) continue;
    map.moveLayer(id, before);
  }
  restackFishingMarkersAboveBasemapDecor(map);
}

/** @deprecated — use syncDepthBasemapLayers */
export function applyDepthOverlay(map: MlMap, on: boolean, origin: string): void {
  syncDepthBasemapLayers(map, on, origin);
}