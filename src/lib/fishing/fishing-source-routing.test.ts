import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  FISHING_BATTENKILL_TEST_BBOX,
  FISHING_BERKSHIRES_TEST_BBOX,
  FISHING_FARMINGTON_TEST_BBOX,
  FISHING_GIS_SOURCES,
  FISHING_MAINE_COAST_TEST_BBOX,
  FISHING_NORTH_JERSEY_TEST_BBOX,
  FISHING_RANGELEY_TEST_BBOX,
  FISHING_RHODE_ISLAND_TEST_BBOX,
  FISHING_SANDY_HOOK_TEST_BBOX,
  FISHING_WHITE_MOUNTAINS_TEST_BBOX,
} from './fishing-gis-types';
import { degradedFishingLoad, getFishingSource } from './fishing-source-registry';
import { fishingSourcesForBbox } from './fishing-source-routing';

describe('fishing source routing', () => {
  test('includes VT and not NH on Battenkill', () => {
    const sources = fishingSourcesForBbox(FISHING_BATTENKILL_TEST_BBOX);
    assert.ok(sources.includes('vt'));
    assert.ok(!sources.includes('nh'));
  });

  test('includes NH on White Mountains', () => {
    const sources = fishingSourcesForBbox(FISHING_WHITE_MOUNTAINS_TEST_BBOX);
    assert.ok(sources.includes('nh'));
    assert.ok(!sources.includes('vt'));
  });
});
describe('fishing source registry', () => {
  test('border viewport on the Connecticut River asks for both states', () => {
    const sources = fishingSourcesForBbox('-72.6,43.0,-72.3,43.3');
    assert.ok(sources.includes('vt') && sources.includes('nh'));
  });

  test('a viewport outside every built state asks for nothing', () => {
    assert.deepEqual(fishingSourcesForBbox('-82.0,40.3,-81.6,40.6'), []);
  });

  test('Sandy Hook asks for NOAA tides, harbor measured, and extra USGS; Wyoming Valley does not', () => {
    const coast = fishingSourcesForBbox('-74.20,39.90,-73.90,40.50');
    assert.ok(coast.includes('coops'));
    assert.ok(coast.includes('coops-harbor'));
    assert.ok(coast.includes('usgs-extra'));
    const inland = fishingSourcesForBbox('-76.2,41.3,-76.0,41.6');
    assert.ok(!inland.includes('coops'));
    assert.ok(inland.includes('usgs-extra'));
  });

  test('unknown source id is not in the registry; known ones are', () => {
    assert.equal(getFishingSource('zz'), null);
    for (const id of FISHING_GIS_SOURCES) assert.equal(getFishingSource(id)?.id, id);
  });

  test('a state host throwing becomes a degraded empty result', () => {
    const degraded = degradedFishingLoad(new Error('boom'));
    assert.equal(degraded.degraded, true);
    assert.equal(degraded.features.length, 0);
  });
});

describe('New York box and Massachusetts routing', () => {
  const ny = (bbox: string) => fishingSourcesForBbox(bbox).includes('ny-dec');

  test('New York is requested where it really is', () => {
    assert.ok(ny('-74.05,44.15,-73.65,44.45'), 'Ausable');
    assert.ok(ny('-75.05,41.85,-74.0,42.25'), 'Catskills');
    assert.ok(ny('-74.0,41.4,-73.9,41.6'), 'Hudson Valley at Beacon');
    assert.ok(ny('-74.1,40.6,-73.8,40.8'), 'New York City');
    assert.ok(ny('-72.2,40.95,-71.9,41.1'), 'Montauk');
    assert.ok(ny('-79.1,42.8,-78.7,43.0'), 'Buffalo');
  });

  test('New York is not requested in neighbouring states', () => {
    assert.ok(!ny('-75.30,40.95,-74.90,41.30'), 'Poconos, PA');
    assert.ok(!ny('-75.15,40.70,-74.65,41.15'), 'north Jersey');
    assert.ok(!ny('-74.20,39.90,-73.90,40.20'), 'Sandy Hook, NJ');
    assert.ok(!ny('-73.20,41.55,-72.70,41.95'), 'Farmington, CT');
    assert.ok(!ny(FISHING_BERKSHIRES_TEST_BBOX), 'Berkshires, MA');
    assert.ok(!ny('-80.40,40.30,-80.10,40.60'), 'Pittsburgh');
    assert.ok(!ny('-74.8,41.15,-74.6,41.4'), 'High Point, NJ');
  });

  test('Massachusetts is requested in the Berkshires and on Cape Cod only', () => {
    const berkshires = fishingSourcesForBbox(FISHING_BERKSHIRES_TEST_BBOX);
    assert.ok(berkshires.includes('ma'));
    assert.ok(!berkshires.includes('ny-dec'));
    assert.ok(fishingSourcesForBbox('-70.7,41.5,-69.9,41.95').includes('ma'));
    assert.ok(!fishingSourcesForBbox('-74.05,44.15,-73.65,44.45').includes('ma'));
  });

  test('the Taconic border asks for both New York and Massachusetts', () => {
    const sources = fishingSourcesForBbox('-73.7,42.2,-73.3,42.5');
    assert.ok(sources.includes('ny-dec') && sources.includes('ma'));
  });

  test('Massachusetts covers Cape Cod, the islands and the south coast', () => {
    const ma = (bbox: string) => fishingSourcesForBbox(bbox).includes('ma');
    assert.ok(ma('-70.5,41.55,-70.0,41.8'), 'Cape Cod');
    assert.ok(ma('-70.7,41.3,-70.4,41.5'), "Martha's Vineyard");
    assert.ok(ma('-70.2,41.2,-69.9,41.35'), 'Nantucket');
    assert.ok(ma('-71.2,41.55,-70.8,41.75'), 'Buzzards Bay');
    assert.ok(ma('-71.2,42.2,-70.9,42.45'), 'Boston');
  });

  test('Massachusetts is not requested in Connecticut or Rhode Island', () => {
    const ma = (bbox: string) => fishingSourcesForBbox(bbox).includes('ma');
    assert.ok(!ma('-72.8,41.6,-72.6,41.8'), 'Hartford, CT');
    assert.ok(!ma('-71.7,41.3,-71.5,41.5'), 'south Rhode Island');
    assert.ok(!ma('-73.2,41.55,-72.7,41.95'), 'Farmington, CT');
  });

  test('Pennsylvania is requested in its own corners and not in neighbouring states', () => {
    const pa = (bbox: string) => fishingSourcesForBbox(bbox).includes('pa');
    assert.ok(pa('-75.30,40.95,-74.90,41.30'), 'Poconos');
    assert.ok(pa('-77.95,40.75,-77.70,40.95'), 'Spring Creek');
    assert.ok(pa('-75.4,39.85,-74.9,40.15'), 'Philadelphia');
    assert.ok(pa('-80.3,41.9,-79.8,42.2'), 'Erie');
    assert.ok(pa('-80.4,40.3,-80.1,40.6'), 'Pittsburgh');
    assert.ok(!pa('-81.0,40.8,-80.6,41.1'), 'Youngstown, OH');
    assert.ok(!pa('-74.20,39.90,-73.90,40.20'), 'Sandy Hook, NJ');
    assert.ok(!pa('-74.7,40.2,-74.4,40.4'), 'Trenton to Princeton, NJ');
    assert.ok(!pa('-74.5,40.7,-74.3,40.9'), 'Morristown, NJ');
    assert.ok(!pa('-74.05,44.15,-73.65,44.45'), 'Ausable, NY');
    assert.ok(!pa('-76.4,42.2,-76.0,42.5'), 'Ithaca, NY');
    assert.ok(!pa('-77.5,39.2,-77.0,39.6'), 'Maryland');
    assert.ok(!pa('-73.20,41.55,-72.70,41.95'), 'Farmington, CT');
  });

  test('border viewports ask for both states, and New York is not asked for PA ground', () => {
    const at = (bbox: string) => fishingSourcesForBbox(bbox);
    assert.ok(at('-76.2,41.9,-76.0,42.1').includes('pa') && at('-76.2,41.9,-76.0,42.1').includes('ny-dec'), 'PA-NY line at Sayre');
    assert.ok(at('-75.2,41.3,-74.8,41.6').includes('pa') && at('-75.2,41.3,-74.8,41.6').includes('ny-dec'), 'Delaware at Port Jervis');
    assert.ok(!at('-76.2,41.3,-76.0,41.6').includes('ny-dec'), 'Wyoming Valley, PA');
    assert.ok(!at('-75.9,40.9,-75.5,41.2').includes('ny-dec'), 'Wilkes-Barre, PA');
  });

  test('New Jersey and Connecticut are requested in their test bboxes only', () => {
    const nj = (bbox: string) => fishingSourcesForBbox(bbox).includes('nj');
    const ct = (bbox: string) => fishingSourcesForBbox(bbox).includes('ct');
    assert.ok(nj(FISHING_NORTH_JERSEY_TEST_BBOX));
    assert.ok(nj(FISHING_SANDY_HOOK_TEST_BBOX));
    assert.ok(ct(FISHING_FARMINGTON_TEST_BBOX));
    assert.ok(!nj(FISHING_FARMINGTON_TEST_BBOX), 'Farmington is CT, not NJ');
    assert.ok(!ct(FISHING_NORTH_JERSEY_TEST_BBOX), 'north Jersey is not CT');
    assert.ok(!nj(FISHING_BERKSHIRES_TEST_BBOX));
    assert.ok(!ct('-71.7,41.3,-71.5,41.5'), 'south Rhode Island');
  });

  test('Delaware River and Long Island Sound borders can ask for two states', () => {
    const at = (bbox: string) => fishingSourcesForBbox(bbox);
    assert.ok(at('-75.05,40.55,-74.85,40.75').includes('nj') && at('-75.05,40.55,-74.85,40.75').includes('pa'), 'lower Delaware');
    assert.ok(at('-73.55,41.0,-73.25,41.25').some((s) => s === 'nj' || s === 'ny-dec'), 'western Long Island Sound');
    assert.ok(at('-73.55,42.0,-73.25,42.08').includes('ma') && at('-73.55,42.0,-73.25,42.08').includes('ct'), 'MA–CT line');
  });

  test('Rhode Island is requested in-state only', () => {
    const ri = (bbox: string) => fishingSourcesForBbox(bbox).includes('ri');
    assert.ok(ri(FISHING_RHODE_ISLAND_TEST_BBOX));
    assert.ok(ri('-71.7,41.3,-71.5,41.5'), 'south RI');
    assert.ok(!ri(FISHING_FARMINGTON_TEST_BBOX));
    assert.ok(!ri(FISHING_BERKSHIRES_TEST_BBOX));
    assert.ok(!ri('-71.4,44.0,-70.9,44.35'), 'White Mountains');
  });

  test('Narragansett Bay can ask for both Rhode Island and Massachusetts', () => {
    const sources = fishingSourcesForBbox('-71.5,41.4,-71.2,41.7');
    assert.ok(sources.includes('ri') && sources.includes('ma'));
  });

  test('Maine is requested in Rangeley and on the coast, not in Ohio or NH White Mountains', () => {
    const me = (bbox: string) => fishingSourcesForBbox(bbox).includes('me');
    assert.ok(me(FISHING_RANGELEY_TEST_BBOX));
    assert.ok(me(FISHING_MAINE_COAST_TEST_BBOX));
    assert.ok(!me('-82.0,40.3,-81.6,40.6'), 'Ohio');
    assert.ok(!me(FISHING_WHITE_MOUNTAINS_TEST_BBOX), 'NH White Mountains');
    assert.ok(!me('-71.25,44.35,-71.15,44.45'), 'Gorham NH');
  });

  test('Cape Ann and Portland coast edges stay in their states', () => {
    const at = (bbox: string) => fishingSourcesForBbox(bbox);
    assert.ok(at('-70.7,42.5,-70.4,42.7').includes('ma'));
    assert.ok(!at('-70.7,42.5,-70.4,42.7').includes('me'));
    assert.ok(at('-70.3,43.6,-70.0,43.85').includes('me'));
    assert.ok(!at('-70.3,43.6,-70.0,43.85').includes('nh'));
  });
});
