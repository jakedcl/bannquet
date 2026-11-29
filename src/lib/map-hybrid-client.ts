import type { Map as MlMap, StyleSpecification } from 'maplibre-gl';
import { catalogPeaksGeoJson } from '@/lib/map-catalog-peaks';
import {
  CONTOUR_LABELS,
  CONTOUR_LINES,
  CONTOUR_SOURCE,
  contourLabelLayer,
  contourLineLayer,
  contourVectorSource,
  ensureContourDem,
} from '@/lib/map-contour';
import {
  CATALOG_PEAKS_SOURCE,
  catalogPeakLayer,
  osmMountainPeakLayer,
  pickHybridOsmLayers,
} from '@/lib/map-hybrid-layers';

const HYBRID_OS_PREFIX = 'bannquet-hybrid-osm-';
const RASTER_ID = 'bannquet-raster';
const HILLSHADE_ID = 'bannquet-hillshade';

function removeHybridOverlays(map: MlMap) {
  for (const layer of map.getStyle().layers ?? []) {
    const { id } = layer;
    if (
      id === CONTOUR_LABELS ||
      id === CONTOUR_LINES ||
      id.startsWith(HYBRID_OS_PREFIX) ||
      id.startsWith('bannquet-hybrid-')
    ) {
      if (map.getLayer(id)) map.removeLayer(id);
    }
  }
  if (map.getSource(CONTOUR_SOURCE)) map.removeSource(CONTOUR_SOURCE);
  if (map.getSource(CATALOG_PEAKS_SOURCE)) map.removeSource(CATALOG_PEAKS_SOURCE);
}

/** Satellite + hillshade + Terrarium contours and trimmed OSM topo details. */
export function applyHybridTopoOverlays(
  map: MlMap,
  terrainTileUrl: string,
  libertyStyle: StyleSpecification | null,
): void {
  removeHybridOverlays(map);

  const dem = ensureContourDem(terrainTileUrl);

  if (!map.getSource(CONTOUR_SOURCE)) {
    map.addSource(CONTOUR_SOURCE, contourVectorSource(dem));
  }
  const before =
    map.getLayer('explore-route-casing')?.id ??
    map.getStyle().layers?.find((l) => l.type === 'symbol' || l.id.startsWith('explore-'))?.id;

  map.addLayer(contourLineLayer(), before);
  map.addLayer(contourLabelLayer(), before);

  const openmaptiles = libertyStyle?.sources?.openmaptiles ? 'openmaptiles' : null;
  if (openmaptiles && libertyStyle) {
    for (const layer of pickHybridOsmLayers(libertyStyle)) {
      const id = `${HYBRID_OS_PREFIX}${layer.id}`;
      if (map.getLayer(id)) continue;
      map.addLayer({ ...layer, id }, before);
    }
    if (!map.getLayer('bannquet-hybrid-osm-peaks')) {
      map.addLayer(osmMountainPeakLayer(openmaptiles), before);
    }
  }

  if (!map.getSource(CATALOG_PEAKS_SOURCE)) {
    map.addSource(CATALOG_PEAKS_SOURCE, { type: 'geojson', data: catalogPeaksGeoJson() });
  }
  if (!map.getLayer('bannquet-hybrid-catalog-peaks')) {
    map.addLayer(catalogPeakLayer(), before);
  }

  // Keep imagery above OFM underlay fills; contours stack above hillshade.
  if (map.getLayer(RASTER_ID)) map.moveLayer(RASTER_ID);
  if (map.getLayer(HILLSHADE_ID)) map.moveLayer(HILLSHADE_ID);
}