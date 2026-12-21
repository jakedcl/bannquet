import type { DataDrivenPropertyValueSpecification, GeoJSONSource, Map as MlMap } from 'maplibre-gl';
import { WPC_WSSI_FILL_COLOR } from '@/lib/maps/wpc-wssi';

export const WSSI_SOURCE_ID = 'wpc-wssi';
export const WSSI_FILL_LAYER_ID = 'wpc-wssi-fill';
export const WSSI_LINE_LAYER_ID = 'wpc-wssi-line';

export function mountWpcWssiLayers(
  map: MlMap,
  beforeId?: string,
): () => void {
  map.addSource(WSSI_SOURCE_ID, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer(
    {
      id: WSSI_FILL_LAYER_ID,
      type: 'fill',
      source: WSSI_SOURCE_ID,
      paint: {
        'fill-color': WPC_WSSI_FILL_COLOR as DataDrivenPropertyValueSpecification<string>,
        'fill-opacity': 0.55,
      },
    },
    beforeId,
  );
  map.addLayer(
    {
      id: WSSI_LINE_LAYER_ID,
      type: 'line',
      source: WSSI_SOURCE_ID,
      paint: { 'line-color': '#6e6e6e', 'line-width': 0.8 },
    },
    beforeId,
  );
  return () => {
    if (map.getLayer(WSSI_LINE_LAYER_ID)) map.removeLayer(WSSI_LINE_LAYER_ID);
    if (map.getLayer(WSSI_FILL_LAYER_ID)) map.removeLayer(WSSI_FILL_LAYER_ID);
    if (map.getSource(WSSI_SOURCE_ID)) map.removeSource(WSSI_SOURCE_ID);
  };
}

export function setWpcWssiGeoJson(map: MlMap, data: GeoJSON.FeatureCollection): void {
  const source = map.getSource(WSSI_SOURCE_ID) as GeoJSONSource | undefined;
  if (source) source.setData(data);
}