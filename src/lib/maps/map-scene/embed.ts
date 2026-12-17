import type { GeoJSONSource, Map as MlMap } from 'maplibre-gl';
import { MAP_PIN_HALO_COLOR } from '@/lib/maps/map-pin-style';
import { MAP_PIN_DOT_SIZE_AT_FULL_ZOOM } from '@/lib/maps/map-pin-style';
import { loadBasemapStyle, type LoadedBasemapStyle } from '@/lib/maps/map-basemap-style';
import { terrainTileUrl } from '@/lib/maps/map-terrain';
import type { BasemapId } from '@/lib/maps/map';

/** Many colored pins (places directory, etc.). Replaces source data when the source already exists. */
export function syncScenePointsLayer(
  map: MlMap,
  sourceId: string,
  layerId: string,
  features: GeoJSON.FeatureCollection<GeoJSON.Point>,
) {
  if (map.getSource(sourceId)) {
    (map.getSource(sourceId) as GeoJSONSource).setData(features);
    return;
  }
  map.addSource(sourceId, { type: 'geojson', data: features });
  map.addLayer({
    id: layerId,
    source: sourceId,
    type: 'circle',
    paint: {
      'circle-radius': MAP_PIN_DOT_SIZE_AT_FULL_ZOOM,
      'circle-color': ['get', 'color'],
      'circle-stroke-width': 1.25,
      'circle-stroke-color': MAP_PIN_HALO_COLOR,
    },
  });
}

export function mountScenePointLayer(
  map: MlMap,
  sourceId: string,
  layerId: string,
  lng: number,
  lat: number,
  color: string,
  label?: string,
) {
  const data: GeoJSON.FeatureCollection = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [lng, lat] },
        properties: { color, name: label ?? '' },
      },
    ],
  };
  if (map.getSource(sourceId)) {
    (map.getSource(sourceId) as GeoJSONSource).setData(data);
    return;
  }
  map.addSource(sourceId, { type: 'geojson', data });
  map.addLayer({
    id: layerId,
    source: sourceId,
    type: 'circle',
    paint: {
      'circle-radius': MAP_PIN_DOT_SIZE_AT_FULL_ZOOM,
      'circle-color': color,
      'circle-stroke-width': 1.25,
      'circle-stroke-color': MAP_PIN_HALO_COLOR,
    },
  });
}

export async function loadEmbeddedBasemap(
  map: MlMap,
  basemap: BasemapId = 'topo',
): Promise<LoadedBasemapStyle> {
  const loaded = await loadBasemapStyle(basemap, terrainTileUrl());
  map.setStyle(loaded.style as never);
  return loaded;
}