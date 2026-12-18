import type { Map as MlMap } from 'maplibre-gl';
import { TERRAIN_ATTRIBUTION, TERRAIN_TILE_PATH } from '@/lib/maps/map';
import { whenMapStyleReady } from '@/lib/maps/map-style-ready';

/** The terrain tiles' address in the browser (the site proxies the free AWS Terrarium tiles). */
export function terrainTileUrl(): string {
  return `${window.location.origin}${TERRAIN_TILE_PATH}`;
}

const SKY = {
  'sky-color': '#8fb8e8',
  'horizon-color': '#dbe9f6',
  'fog-color': '#e8eef4',
  'sky-horizon-blend': 0.6,
  'horizon-fog-blend': 0.7,
  'fog-ground-blend': 0.2,
} as const;

/**
 * Turns the 3D view on or off. One copy for every map: the map brings its own terrain source id (so two
 * maps never share one) and how steeply it tilts. `ease` animates the tilt; without it the change is instant.
 */
export function applyMapTerrain(
  map: MlMap,
  on: boolean,
  ease: boolean,
  options: { sourceId: string; tiltPitch: number },
): void {
  whenMapStyleReady(map, () => applyMapTerrainLoaded(map, on, ease, options));
}

function applyMapTerrainLoaded(
  map: MlMap,
  on: boolean,
  ease: boolean,
  options: { sourceId: string; tiltPitch: number },
): void {
  if (on) {
    if (!map.getSource(options.sourceId)) {
      map.addSource(options.sourceId, {
        type: 'raster-dem',
        tiles: [terrainTileUrl()],
        encoding: 'terrarium',
        tileSize: 256,
        maxzoom: 13,
        attribution: TERRAIN_ATTRIBUTION,
      });
    }
    map.setTerrain({ source: options.sourceId, exaggeration: 1.05 });
    map.setSky(SKY);
    if (ease) map.easeTo({ pitch: options.tiltPitch, duration: 900 });
    return;
  }
  if (!ease) {
    map.setTerrain(null);
    return;
  }
  map.easeTo({ pitch: 0, bearing: 0, duration: 700 });
  map.once('moveend', () => map.setTerrain(null));
}
