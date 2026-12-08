import assert from 'node:assert/strict';
import test from 'node:test';
import { BASEMAP_ATTRIBUTION, TERRAIN_ATTRIBUTION, USGS_TILE_BOUNDS, clusterHeading } from './map';
import {
  basemapRasterVisibility,
  HYBRID_QUADS_LAYER,
  hybridBasemapWithoutLabels,
  rasterBeforeLayerId,
  styleForBasemap,
  TOPO_USA_LAYER,
  USGS_RASTER_MUTE_PAINT,
} from './map-style';

const STYLE = {
  version: 8,
  sources: { openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
  layers: [
    { id: 'background', type: 'background' },
    { id: 'water', type: 'fill', source: 'openmaptiles' },
    { id: 'road', type: 'line', source: 'openmaptiles' },
    { id: 'place', type: 'symbol', source: 'openmaptiles' },
  ],
};

test('basemap styles use USGS rasters with OpenFreeMap fallback and hybrid hillshade', () => {
  const topo = styleForBasemap(STYLE, 'topo');
  assert.equal(topo.layers?.at(-1)?.id, TOPO_USA_LAYER);
  assert.equal(topo.layers?.some((layer) => layer.id === 'water'), true);
  assert.equal(topo.layers?.some((layer) => layer.id === 'road'), false);
  assert.equal(JSON.stringify(topo.sources).includes('World_Physical_Map'), true);
  assert.equal(JSON.stringify(topo.sources).includes('World_Topo_Map'), true);
  assert.equal(JSON.stringify(topo.sources).includes('USA_Topo_Maps'), true);
  assert.equal((topo.sources?.['bannquet-topo-usa'] as { maxzoom?: number })?.maxzoom, 15);
  assert.equal(
    JSON.stringify(topo.sources?.['bannquet-topo-usa']).includes(String(USGS_TILE_BOUNDS[0])),
    true,
  );
  assert.equal(BASEMAP_ATTRIBUTION.topo.includes('Natural Earth'), true);
  assert.equal(BASEMAP_ATTRIBUTION.topo.includes('World_Topo_Map') || BASEMAP_ATTRIBUTION.topo.includes('medium scales'), true);
  const usaRaster = topo.layers?.find((layer) => layer.id === TOPO_USA_LAYER) as { paint?: Record<string, unknown> };
  assert.deepEqual(usaRaster?.paint?.['raster-saturation'], USGS_RASTER_MUTE_PAINT['raster-saturation']);
  const usaOpacity = usaRaster?.paint?.['raster-opacity'] as unknown[];
  assert.equal(usaOpacity?.[0], 'interpolate');
  assert.equal(usaOpacity?.[3], 11);

  const satellite = styleForBasemap(STYLE, 'satellite');
  assert.equal(satellite.layers?.at(-1)?.type, 'raster');
  assert.equal(satellite.layers?.some((layer) => layer.id === 'water'), true);
  assert.equal(satellite.layers?.some((layer) => layer.id === 'road'), true);
  assert.equal(JSON.stringify(satellite.sources).includes('World_Imagery'), true);
  assert.equal((satellite.sources?.['bannquet-raster'] as { maxzoom?: number })?.maxzoom, 19);
  assert.equal(BASEMAP_ATTRIBUTION.satellite.includes('Maxar'), true);

  const hybrid = styleForBasemap(STYLE, 'hybrid');
  const ids = hybrid.layers?.map((layer) => layer.id) ?? [];
  assert.equal(ids.includes('bannquet-raster'), true);
  assert.equal(ids.includes(HYBRID_QUADS_LAYER), true);
  assert.ok(JSON.stringify(hybrid.sources).includes('USA_Topo_Maps'));
  assert.equal(ids.includes('water'), true);
  assert.equal(ids.includes('road'), true);
  assert.equal(ids.some((id) => id === 'place'), true);
  assert.equal(BASEMAP_ATTRIBUTION.hybrid.includes('OpenStreetMap'), true);
  assert.equal(BASEMAP_ATTRIBUTION.hybrid.includes('National Geographic'), true);
  assert.equal(TERRAIN_ATTRIBUTION.includes('Terrarium'), true);

  const bare = hybridBasemapWithoutLabels();
  assert.equal(bare.layers?.some((layer) => layer.id === HYBRID_QUADS_LAYER), true);
  assert.equal(Object.keys(bare.sources ?? {}).length, 2);
  assert.equal(STYLE.layers.length, 4);
});

test('a cluster popup counts marker types instead of calling them stops', () => {
  assert.equal(clusterHeading(['route', 'route', 'pin']), '2 routes, 1 pin');
  assert.equal(clusterHeading(['route']), '1 route');
  assert.equal(clusterHeading(['photo', 'photo']), '2 photos');
  assert.equal(clusterHeading(['photo', 'pin', 'route']), '1 route, 1 pin, 1 photo');
  assert.equal(clusterHeading(['', 'note']), '2 items here');
  assert.equal(clusterHeading(['route', '']), '1 route, 1 item');
});
test('basemapRasterVisibility selects topo, imagery, hybrid quads, and vector labels', () => {
  assert.deepEqual(basemapRasterVisibility('topo'), {
    topo: true,
    imagery: false,
    hybridQuads: false,
    openFreeMap: false,
  });
  assert.deepEqual(basemapRasterVisibility('fishing'), basemapRasterVisibility('topo'));
  assert.deepEqual(basemapRasterVisibility('satellite'), {
    topo: false,
    imagery: true,
    hybridQuads: false,
    openFreeMap: true,
  });
  assert.deepEqual(basemapRasterVisibility('hybrid'), {
    topo: false,
    imagery: true,
    hybridQuads: true,
    openFreeMap: true,
  });
});

test('the Topo / Satellite raster sits under routes and pins, never on top of them', () => {
  const basemap = [
    { id: 'background', type: 'background' },
    { id: 'water', type: 'fill', source: 'openmaptiles' },
    { id: 'ne2', type: 'raster', source: 'ne2_shaded' },
    { id: TOPO_USA_LAYER, type: 'raster', source: 'bannquet-topo-usa' },
  ];
  // Explore map: route layers come next, so the raster goes under the first one.
  assert.equal(
    rasterBeforeLayerId([...basemap, { id: 'explore-route-casing', type: 'line', source: 'explore-routes' }]),
    'explore-route-casing',
  );
  // Group map layers have plain names but their own source.
  assert.equal(
    rasterBeforeLayerId([...basemap, { id: 'route-casing', type: 'line', source: 'routes' }]),
    'route-casing',
  );
  assert.equal(rasterBeforeLayerId([...basemap, { id: 'routes', type: 'line', source: 'routes' }]), 'routes');
  // Nothing above the basemap yet: on top is right.
  assert.equal(rasterBeforeLayerId(basemap), undefined);
});
