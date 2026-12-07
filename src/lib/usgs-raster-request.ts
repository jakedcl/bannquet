import type { RequestParameters, ResourceType } from 'maplibre-gl';
import { USGS_TILE_BOUNDS } from './maps/map';

/** 1×1 transparent PNG — used instead of fetching USGS imagery outside coverage. */
export const TRANSPARENT_TILE =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChAGA60e6kgAAAABJRU5ErkJggg==';

const USGS_TILE = /\/MapServer\/tile\/(\d+)\/(\d+)\/(\d+)/;

function tileLatitude(row: number, zoom: number): number {
  const n = Math.PI - (2 * Math.PI * row) / 2 ** zoom;
  return (180 / Math.PI) * Math.atan(Math.sinh(n));
}

/** Geographic bounds of an XYZ/ArcGIS tile (west, south, east, north). */
export function tileBoundsLngLat(zoom: number, rowY: number, colX: number): [number, number, number, number] {
  const tiles = 2 ** zoom;
  const west = (colX / tiles) * 360 - 180;
  const east = ((colX + 1) / tiles) * 360 - 180;
  const north = tileLatitude(rowY, zoom);
  const south = tileLatitude(rowY + 1, zoom);
  return [west, south, east, north];
}

export function tileIntersectsUsgsBounds(zoom: number, rowY: number, colX: number): boolean {
  const [west, south, east, north] = tileBoundsLngLat(zoom, rowY, colX);
  const [uWest, uSouth, uEast, uNorth] = USGS_TILE_BOUNDS;
  return west <= uEast && east >= uWest && south <= uNorth && north >= uSouth;
}

export function usgsRasterTransformRequest(url: string, resourceType?: ResourceType): RequestParameters | undefined {
  if (resourceType !== 'Image' && resourceType !== 'Tile') return undefined;
  if (!url.includes('basemap.nationalmap.gov')) return undefined;
  const match = url.match(USGS_TILE);
  if (!match) return undefined;
  const zoom = Number(match[1]);
  const rowY = Number(match[2]);
  const colX = Number(match[3]);
  if (!tileIntersectsUsgsBounds(zoom, rowY, colX)) {
    return { url: TRANSPARENT_TILE };
  }
  return undefined;
}