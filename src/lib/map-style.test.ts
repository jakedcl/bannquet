import assert from 'node:assert/strict';
import test from 'node:test';
import { BASEMAP_ATTRIBUTION, TERRAIN_ATTRIBUTION, USGS_TILE_BOUNDS, clusterHeading } from './map';
import {
  hybridBasemapWithoutLabels,
  rasterBeforeLayerId,
  styleForBasemap,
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
  assert.equal(topo.layers?.at(-1)?.id, 'bannquet-raster');
  assert.equal((topo.layers?.at(-1) as { minzoom?: number })?.minzoom, 0);
  assert.equal(topo.layers?.some((layer) => layer.id === 'water'), true);
  assert.equal(topo.layers?.some((layer) => layer.id === 'road'), false);
  assert.equal(JSON.stringify(topo.sources).includes('USA_Topo_Maps'), true);
  assert.equal((topo.sources?.['bannquet-raster'] as { maxzoom?: number })?.maxzoom, 15);
  assert.equal(JSON.stringify(topo.sources?.['bannquet-raster']).includes(String(USGS_TILE_BOUNDS[0])), true);
  assert.equal(BASEMAP_ATTRIBUTION.topo.includes('Esri'), true);
  const topoRaster = topo.layers?.find((layer) => layer.id === 'bannquet-raster') as { paint?: Record<string, unknown> };
  assert.deepEqual(topoRaster?.paint?.['raster-saturation'], USGS_RASTER_MUTE_PAINT['raster-saturation']);
  assert.equal(topoRaster?.paint?.['raster-opacity'], 0.9);

  const satellite = styleForBasemap(STYLE, 'satellite');
  assert.equal(satellite.layers?.at(-1)?.type, 'raster');
  assert.equal(satellite.layers?.some((layer) => layer.id === 'water'), true);
  assert.equal(satellite.layers?.some((layer) => layer.id === 'road'), true);
  assert.equal(JSON.stringify(satellite.sources).includes('USGSImageryOnly'), true);
  assert.equal(JSON.stringify(satellite.sources?.['bannquet-raster']).includes(String(USGS_TILE_BOUNDS[0])), true);
  assert.equal(BASEMAP_ATTRIBUTION.satellite.includes('The National Map'), true);

  const hybrid = styleForBasemap(STYLE, 'hybrid');
  const ids = hybrid.layers?.map((layer) => layer.id) ?? [];
  assert.equal(ids.includes('bannquet-raster'), true);
  assert.equal(ids.includes('bannquet-hillshade'), true);
  assert.equal(ids.includes('water'), true);
  assert.equal(ids.includes('road'), true);
  assert.equal(ids.some((id) => id === 'place'), true);
  assert.equal(BASEMAP_ATTRIBUTION.hybrid.includes('OpenStreetMap'), true);
  assert.equal(TERRAIN_ATTRIBUTION.includes('Terrarium'), true);

  const bare = hybridBasemapWithoutLabels();
  assert.equal(bare.layers?.some((layer) => layer.id === 'bannquet-hillshade'), true);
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
test('the Topo / Satellite raster sits under routes and pins, never on top of them', () => {
  const basemap = [
    { id: 'background', type: 'background' },
    { id: 'water', type: 'fill', source: 'openmaptiles' },
    { id: 'ne2', type: 'raster', source: 'ne2_shaded' },
    { id: 'bannquet-raster', type: 'raster', source: 'bannquet-raster' },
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
