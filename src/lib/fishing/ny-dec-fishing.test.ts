import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  FISHING_AUSABLE_TEST_BBOX,
  FISHING_CATSKILLS_TEST_BBOX,
  loadNyDecFishing,
  nyDecFishingActiveForBbox,
} from './ny-dec-fishing';

describe('NY DEC fishing loader', () => {
  test('bbox gating skips outside New York', () => {
    assert.equal(nyDecFishingActiveForBbox('-71.7,44.0,-71.55,44.25'), false);
    assert.equal(nyDecFishingActiveForBbox(FISHING_AUSABLE_TEST_BBOX), true);
  });

  test('empty load outside NY', async () => {
    const body = await loadNyDecFishing({ bbox: '-72,42,-71,43', zoom: 11 });
    assert.equal(body.features.length, 0);
  });
});

const hasNetwork =
  process.env.CI !== 'true' || process.env.FISHING_LIVE_TEST === '1';

describe('NY DEC fishing live regions', { skip: !hasNetwork }, () => {
  test('West Branch Ausable and Catskills DEC layers', async () => {
    const zoom = 11;
    const [ausable, catskills] = await Promise.all([
      loadNyDecFishing({ bbox: FISHING_AUSABLE_TEST_BBOX, zoom }),
      loadNyDecFishing({ bbox: FISHING_CATSKILLS_TEST_BBOX, zoom }),
    ]);
    assert.ok((ausable.counts.trout_stream ?? 0) >= 5, 'Ausable trout streams');
    assert.ok((catskills.counts.trout_stream ?? 0) >= 10, 'Catskills trout streams');
    assert.ok((catskills.counts.pfr_access ?? 0) >= 20, 'Catskills PFR polygons');
  });
});