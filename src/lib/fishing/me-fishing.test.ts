import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { meLaunchDetail, mePfasAdvisoryDetail } from './fishing-detail';
import { FISHING_MAINE_COAST_TEST_BBOX, FISHING_RANGELEY_TEST_BBOX, FISHING_WHITE_MOUNTAINS_TEST_BBOX } from './fishing-gis-types';
import { loadMeFishing } from './me-fishing';
import { bboxTouchesState } from '@/lib/backcountry/state-bbox';

describe('Maine detail helpers', () => {
  test('launch detail mentions tide and town', () => {
    const detail = meLaunchDetail({ MCD: 'Rangeley', TIDE_COMBO: 'Freshwater', TYPERAMP: 'Concrete' });
    assert.ok(detail.includes('Rangeley'));
    assert.ok(detail.includes('Freshwater'));
  });
  test('PFAS advisory is clearly not a fishing spot', () => {
    const detail = mePfasAdvisoryDetail({ AreaDescription: 'Do not eat fish.' });
    assert.ok(detail.toLowerCase().includes('not a fishing spot'));
    assert.ok(detail.toLowerCase().includes('do not eat'));
  });
});

describe('Maine view boxes', () => {
  test('White Mountains NH viewport does not touch Maine', () => {
    const wm: [number, number, number, number] = [-71.4, 44.0, -70.9, 44.35];
    assert.equal(bboxTouchesState(wm, 'ME'), false);
    assert.equal(bboxTouchesState(wm, 'NH'), true);
  });
});

const hasNetwork = process.env.CI !== 'true' || process.env.FISHING_LIVE_TEST === '1';
const BUDGET_BYTES = 250 * 1024;

describe('ME fishing loader (live)', { skip: !hasNetwork }, () => {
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