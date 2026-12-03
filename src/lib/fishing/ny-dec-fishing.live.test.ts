import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  FISHING_AUSABLE_TEST_BBOX,
  FISHING_CATSKILLS_TEST_BBOX,
  loadNyDecFishing,
} from './ny-dec-fishing';


describe('NY DEC fishing live regions', () => {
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
