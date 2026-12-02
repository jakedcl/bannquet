import assert from 'node:assert/strict';
import { afterEach, describe, test } from 'node:test';
import { FRANCONIA_TEST_BBOX, VT_AT_TEST_BBOX } from './at';
import { loadNhBackcountry, NH_PRESIDENTIALS_TEST_BBOX } from './nh';
import { loadMaBackcountry, MA_BLUE_HILLS_WACHUSETT_TEST_BBOX, MA_GREYLOCK_TEST_BBOX } from './ma';
import { loadVtBackcountry, VT_GREEN_MOUNTAINS_TEST_BBOX } from './vt';
import { backcountrySourcesForBbox } from './source-routing';

const TEST_LINE: GeoJSON.LineString = {
  type: 'LineString',
  coordinates: [[-71.28, 44.22], [-71.27, 44.23]],
};
const TEST_POINT: GeoJSON.Point = { type: 'Point', coordinates: [-71.28, 44.22] };
const TEST_POLYGON: GeoJSON.Polygon = {
  type: 'Polygon',
  coordinates: [[[-71.28, 44.22], [-71.27, 44.22], [-71.27, 44.23], [-71.28, 44.23], [-71.28, 44.22]]],
};

function featureCollection(features: GeoJSON.Feature[]): Response {
  return Response.json({ type: 'FeatureCollection', features });
}

function lineFeatures(n: number, props: (i: number) => Record<string, unknown>): GeoJSON.Feature[] {
  return Array.from({ length: n }, (_, i) => ({
    type: 'Feature',
    geometry: TEST_LINE,
    properties: props(i),
  }));
}

function pointFeatures(propsList: Record<string, unknown>[]): GeoJSON.Feature[] {
  return propsList.map((properties) => ({
    type: 'Feature',
    geometry: TEST_POINT,
    properties,
  }));
}

function mockArcgisFetch(input: RequestInfo | URL): Response | Promise<Response> {
  const url = String(input);
  if (!url.includes('f=geojson') && !url.includes('/query')) {
    return Response.json({ error: 'unexpected' }, { status: 404 });
  }

  const layerMatch = url.match(/\/(\d+)\/query/);
  const layerId = layerMatch ? Number(layerMatch[1]) : -1;

  if (url.includes('CSD_RecreationResources')) {
    if (layerId === 2) {
      return featureCollection(lineFeatures(40, (i) => ({
        objectid: i,
        trailname: `Trail ${i}`,
        hiking: 'Y',
      })));
    }
    if (layerId === 1) {
      return featureCollection(pointFeatures([
        { objectid: 1, poiname: 'Lot A', type: 'Parking' },
        { objectid: 2, poiname: 'TH', type: 'Trailhead' },
        { objectid: 3, poiname: 'Lean', type: 'Shelter' },
      ]));
    }
  }

  if (url.includes('FIRE_TOWERS')) {
    return featureCollection(pointFeatures([{ OBJECTID: 1, POINTID: 1, NAME: 'Tower', TOWNNAME: 'Town' }]));
  }

  if (url.includes('OpenSpaceLevProt')) {
    return featureCollection([]);
  }

  if (url.includes('DCR_Roads_and_Trails_Arcs')) {
    if (layerId === 0) {
      return featureCollection(lineFeatures(60, (i) => ({
        OBJECTID: i,
        NAME: `Trail ${i}`,
        TYPE: 'Trail',
      })));
    }
  }

  if (url.includes('DCR_Roads_and_Trails_Pts')) {
    return featureCollection(pointFeatures([
      { OBJECTID: 1, TYPE: 'Parking Area' },
      { OBJECTID: 2, TYPE: 'Vista' },
    ]));
  }

  if (url.includes('MAP_ANR_ANRATLASFPR_WM_NOCACHE') || url.includes('anrmaps.vermont.gov')) {
    if (layerId === 3) {
      return featureCollection(lineFeatures(8, (i) => ({
        OBJECTID: i,
        TrailName: `Hike ${i}`,
        RouteType: 'Trail',
        Designed_Use: 'HIKE',
      })));
    }
    if (layerId === 2) {
      return featureCollection(pointFeatures([
        { OBJECTID: 1, Name: 'TH', SType: 'Trailhead' },
        { OBJECTID: 2, Name: 'Shelter', SType: 'Trail Shelter' },
        { OBJECTID: 3, Name: 'View', SType: 'Vista' },
      ]));
    }
    if (layerId === 23) {
      return featureCollection(pointFeatures([{ OBJECTID: 1, Name: 'Lot' }]));
    }
    if (layerId === 22) {
      return featureCollection([{
        type: 'Feature',
        geometry: TEST_POLYGON,
        properties: { OBJECTID: 1, ANRUnit: 'GMNF', Notes: 'Camp' },
      }]);
    }
  }

  return featureCollection([]);
}

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

describe('backcountry regional loaders', () => {
  test('source routing for Franconia skips NY DEC', () => {
    const sources = backcountrySourcesForBbox(FRANCONIA_TEST_BBOX);
    assert.ok(sources.includes('nh'));
    assert.ok(!sources.includes('ny-dec'));
  });

  test('NH Franconia / Presidentials mix GRANIT trails and DESC towers', async () => {
    globalThis.fetch = async (input) => mockArcgisFetch(input);
    const zoom = 11;
    const [franconia, pres] = await Promise.all([
      loadNhBackcountry({ bbox: FRANCONIA_TEST_BBOX, zoom }),
      loadNhBackcountry({ bbox: NH_PRESIDENTIALS_TEST_BBOX, zoom }),
    ]);
    assert.ok((franconia.counts.trail ?? 0) >= 20, 'GRANIT trails Franconia');
    assert.ok(
      (franconia.counts.shelter ?? 0)
        + (franconia.counts.trailhead ?? 0)
        + (franconia.counts.parking ?? 0)
        + (franconia.counts.hut ?? 0) >= 3,
      'GRANIT facilities Franconia',
    );
    assert.ok((pres.counts.trail ?? 0) >= 30, 'GRANIT trails Presidentials');
  });

  test('MA Greylock and Blue Hills / Wachusett DCR data', async () => {
    globalThis.fetch = async (input) => mockArcgisFetch(input);
    const zoom = 11;
    const [greylock, metro] = await Promise.all([
      loadMaBackcountry({ bbox: MA_GREYLOCK_TEST_BBOX, zoom }),
      loadMaBackcountry({ bbox: MA_BLUE_HILLS_WACHUSETT_TEST_BBOX, zoom }),
    ]);
    assert.ok((greylock.counts.trail ?? 0) >= 50, 'Greylock trails');
    assert.ok(
      (greylock.counts.parking ?? 0) + (greylock.counts.vista ?? 0) >= 2,
      'Greylock facilities',
    );
    assert.ok((metro.counts.trail ?? 0) >= 5, 'Blue Hills / Wachusett trails');
  });

  test('VT Camel Hump / Mansfield atlas features', async () => {
    globalThis.fetch = async (input) => mockArcgisFetch(input);
    const zoom = 11;
    const [greens, vtAt] = await Promise.all([
      loadVtBackcountry({ bbox: VT_GREEN_MOUNTAINS_TEST_BBOX, zoom }),
      loadVtBackcountry({ bbox: VT_AT_TEST_BBOX, zoom }),
    ]);
    assert.ok((greens.counts.trail ?? 0) >= 5, 'VT ANR hike routes');
    assert.ok(
      (greens.counts.shelter ?? 0)
        + (greens.counts.hut ?? 0)
        + (greens.counts.trailhead ?? 0)
        + (greens.counts.parking ?? 0) >= 3,
      'VT recreation sites',
    );
    assert.ok((vtAt.counts.trail ?? 0) >= 3);
  });
});