import type { StyleSpecification } from 'maplibre-gl';
import { ESRI_WORLD_IMAGERY_TILES, OPENFREEMAP_STYLE_URL, type BasemapId } from '@/lib/maps/map';
import {
  hybridBasemapWithoutLabels,
  styleForBasemap,
  topoRasterOnlyStyle,
  usgsRasterOnlyStyle,
} from '@/lib/maps/map-style';

/**
 * The one place a map picks its Topo / Satellite / Hybrid look. Every map canvas calls these instead of keeping
 * its own copy of the choice and the fallback.
 */

/** A look that needs no network call for the vector basemap: the raster-only version of each base mode. */
export function rasterFallbackStyle(basemap: BasemapId): StyleSpecification | string {
  if (basemap === 'hybrid') return hybridBasemapWithoutLabels() as unknown as StyleSpecification;
  if (basemap === 'topo' || basemap === 'fishing' || basemap === 'backcountry') {
    return topoRasterOnlyStyle() as unknown as StyleSpecification;
  }
  if (basemap === 'satellite') return usgsRasterOnlyStyle(ESRI_WORLD_IMAGERY_TILES) as unknown as StyleSpecification;
  return OPENFREEMAP_STYLE_URL;
}

/** Contours use the MapLibre runtime, so it loads only when a hybrid look needs it (and stays out of unit tests). */
async function contourDem(terrainTiles: string): Promise<string> {
  const { ensureContourDem } = await import('@/lib/maps/map-contour');
  return ensureContourDem(terrainTiles).sharedDemProtocolUrl;
}

export type LoadedBasemapStyle = {
  style: StyleSpecification | string;
  /** The OpenFreeMap style the look was composed from; null when the fallback was used. */
  openFreeMap: StyleSpecification | null;
};

/** Fetches OpenFreeMap and composes the look on it. If that fails, returns the raster fallback. */
export async function loadBasemapStyle(
  basemap: BasemapId,
  terrainTiles: string,
  fetchStyle: typeof fetch = fetch,
): Promise<LoadedBasemapStyle> {
  try {
    const response = await fetchStyle(OPENFREEMAP_STYLE_URL);
    if (!response.ok) throw new Error(`OpenFreeMap ${response.status}`);
    const raw = (await response.json()) as StyleSpecification;
    const sharedDem = basemap === 'hybrid' ? (await contourDem(terrainTiles)) : undefined;
    return {
      style: styleForBasemap(raw as never, basemap, terrainTiles, sharedDem) as unknown as StyleSpecification,
      openFreeMap: raw,
    };
  } catch {
    // Hybrid contours still need their shared DEM registered when the vector style is missing.
    if (basemap === 'hybrid') await contourDem(terrainTiles);
    return { style: rasterFallbackStyle(basemap), openFreeMap: null };
  }
}
