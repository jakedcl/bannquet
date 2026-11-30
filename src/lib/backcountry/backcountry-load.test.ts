import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FRANCONIA_TEST_BBOX, VT_AT_TEST_BBOX } from './at';
import { loadNhBackcountry, NH_PRESIDENTIALS_TEST_BBOX } from './nh';
import { loadMaBackcountry, MA_BLUE_HILLS_WACHUSETT_TEST_BBOX, MA_GREYLOCK_TEST_BBOX } from './ma';
import { loadVtBackcountry, VT_GREEN_MOUNTAINS_TEST_BBOX } from './vt';
import { backcountrySourcesForBbox } from './source-routing';

const hasNetwork =
  process.env.CI !== 'true' || process.env.BACKCOUNTRY_LIVE_TEST === '1';

describe('backcountry regional loaders', { skip: !hasNetwork }, () => {
  test('source routing for Franconia skips NY DEC', () => {
    const sources = backcountrySourcesForBbox(FRANCONIA_TEST_BBOX);
    assert.ok(sources.includes('nh'));
    assert.ok(!sources.includes('ny-dec'));
  });

  test('NH Franconia / Presidentials mix GRANIT trails and DESC towers', async () => {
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