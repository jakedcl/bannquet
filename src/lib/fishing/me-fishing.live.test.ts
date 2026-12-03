import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FISHING_MAINE_COAST_TEST_BBOX, FISHING_RANGELEY_TEST_BBOX, FISHING_WHITE_MOUNTAINS_TEST_BBOX } from './fishing-gis-types';
import { loadMeFishing } from './me-fishing';

const BUDGET_BYTES = 250 * 1024;

describe('ME fishing loader (live)', () => {
  const sized = async (bbox: string, zoom: number) => {
    const body = await loadMeFishing({ bbox, zoom });
    return { body, bytes: JSON.stringify(body).length };
  };

  test('Rangeley: launches and heritage waters; under budget', async () => {
    const { body, bytes } = await sized(FISHING_RANGELEY_TEST_BBOX, 11);
    assert.ok((body.counts.boat_launch ?? 0) >= 1);
    assert.ok((body.counts.wild_trout ?? 0) >= 1);
    assert.ok(bytes < BUDGET_BYTES, `${bytes} bytes`);
  });

  test('Portland coast: coastal access', async () => {
    const { body, bytes } = await sized(FISHING_MAINE_COAST_TEST_BBOX, 11);
    assert.ok((body.counts.coastal_access ?? 0) >= 1);
    assert.ok(bytes < BUDGET_BYTES, `${bytes} bytes`);
  });

  test('PFAS advisories are present somewhere in Maine when in view', async () => {
    const fairfield = await loadMeFishing({ bbox: '-69.7,44.6,-69.3,44.9', zoom: 11 });
    assert.ok((fairfield.counts.fish_consumption_advisory ?? 0) >= 1);
    const f = fairfield.features.find((x) => x.properties.kind === 'fish_consumption_advisory');
    assert.ok(f?.properties.href.includes('maine.gov'));
  });

  test('every feature is ME with source note', async () => {
    const { body } = await sized(FISHING_RANGELEY_TEST_BBOX, 11);
    for (const f of body.features) {
      assert.equal(f.properties.state, 'ME');
      assert.ok(f.properties.sourceNote);
      if (f.properties.kind === 'fish_consumption_advisory') {
        assert.ok(f.properties.detail?.toLowerCase().includes('advisory'));
      }
    }
  });

  test('outside Maine is empty', async () => {
    assert.equal((await loadMeFishing({ bbox: '-82.0,40.3,-81.6,40.6', zoom: 11 })).features.length, 0);
    assert.equal(
      (await loadMeFishing({ bbox: FISHING_WHITE_MOUNTAINS_TEST_BBOX, zoom: 11 })).features.length,
      0,
    );
  });
});
