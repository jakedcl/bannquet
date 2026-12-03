import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  FISHING_AUSABLE_TEST_BBOX,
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
