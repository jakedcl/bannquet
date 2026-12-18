import type { Map as MlMap, StyleSpecification } from 'maplibre-gl';
import {
  CONTOUR_LABELS,
  CONTOUR_LINES,
  CONTOUR_SOURCE,
  contourLabelLayer,
  contourLineLayer,
  contourVectorSource,
  ensureContourDem,
} from '@/lib/maps/map-contour';
import {
  CATALOG_PEAKS_SOURCE,
  catalogPeakLayer,
  hybridTrailLayer,
  osmMountainPeakLayer,
  pickHybridOsmLayers,
} from '@/lib/maps/map-hybrid-layers';
import { restackFishingMarkersAboveBasemapDecor } from '@/lib/maps/map-overlay-stack';

const HYBRID_OS_PREFIX = 'bannquet-hybrid-osm-';

let catalogPeaksCache: GeoJSON.FeatureCollection<GeoJSON.Point> | null = null;

async function loadCatalogPeaksGeoJson(): Promise<GeoJSON.FeatureCollection<GeoJSON.Point>> {
  if (catalogPeaksCache) return catalogPeaksCache;
  const res = await fetch('/api/catalog/peak-labels');
  if (!res.ok) throw new Error('Catalog peak labels did not load');
  catalogPeaksCache = (await res.json()) as GeoJSON.FeatureCollection<GeoJSON.Point>;
  return catalogPeaksCache;
}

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
export async function applyHybridTopoOverlays(
  map: MlMap,
  terrainTileUrl: string,
  libertyStyle: StyleSpecification | null,
): Promise<void> {
  // Already on the map: leave it. Taking the layers off and putting them back while the map is drawing labels
  // breaks MapLibre's symbol buffers ("Length of new data is 0...").
  if (map.getLayer(CONTOUR_LINES) && map.getLayer('bannquet-hybrid-catalog-peaks')) return;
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

  const overlayTop = map.getLayer('explore-route-casing')?.id;

  const openmaptiles = map.getSource('openmaptiles')
    ? 'openmaptiles'
    : libertyStyle?.sources?.openmaptiles
      ? 'openmaptiles'
      : null;
  if (openmaptiles && libertyStyle) {
    if (!map.getLayer('bannquet-hybrid-trails')) {
      map.addLayer(hybridTrailLayer(openmaptiles), before);
    }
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
    map.addSource(CATALOG_PEAKS_SOURCE, { type: 'geojson', data: await loadCatalogPeaksGeoJson() });
  }
  if (!map.getLayer('bannquet-hybrid-catalog-peaks')) {
    map.addLayer(catalogPeakLayer(), before);
  }

  for (const id of [CONTOUR_LINES, CONTOUR_LABELS, 'bannquet-hybrid-trails']) {
    if (!map.getLayer(id)) continue;
    map.moveLayer(id, overlayTop);
  }
  for (const layer of map.getStyle().layers ?? []) {
    if (layer.id.startsWith(HYBRID_OS_PREFIX) && map.getLayer(layer.id)) {
      map.moveLayer(layer.id, overlayTop);
    }
  }
  restackFishingMarkersAboveBasemapDecor(map);
}