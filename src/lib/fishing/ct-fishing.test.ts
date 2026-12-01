import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ctFmaRegulation, ctLaunchKind, ctStockedStreamDetail } from './fishing-detail';
import { FISHING_FARMINGTON_TEST_BBOX } from './fishing-gis-types';
import { loadCtFishing } from './ct-fishing';

describe('CT DEEP detail helpers', () => {
  test('launch type maps to ramp or access', () => {
    assert.equal(ctLaunchKind({ LAUNCHTYPE: 'Trailered' }), 'boat_launch');
    assert.equal(ctLaunchKind({ LAUNCHTYPE: 'Cartop' }), 'fishing_access');
  });
  test('stocked stream detail shows a date when present', () => {
    const detail = ctStockedStreamDetail({ STOCKING_TABLE_STOCKDATE: 1773187200000, STOCKING_TABLE_MGT: 'No Special Management ' });
    assert.ok(detail.includes('Last stocked'));
  });
  test('FMA regulation line only when significant', () => {
    assert.equal(ctFmaRegulation({ COMMENT: 'Bass Management Lake', FISH_TYPE: 'Bass' }), '');
    const reg = ctFmaRegulation({ COMMENT: 'Catch and release only, artificial lures', FISH_TYPE: 'Trout' });
    assert.ok(reg.includes('Check current regs'));
  });
});

const hasNetwork = process.env.CI !== 'true' || process.env.FISHING_LIVE_TEST === '1';
const BUDGET_BYTES = 250 * 1024;

describe('CT fishing loader (live)', { skip: !hasNetwork }, () => {
  const sized = async (bbox: string, zoom: number) => {
    const body = await loadCtFishing({ bbox, zoom });
    return { body, bytes: JSON.stringify(body).length };
  };

  test('Farmington: launches, stocked streams, and management areas; under budget', async () => {
    const { body, bytes } = await sized(FISHING_FARMINGTON_TEST_BBOX, 11);
    assert.ok((body.counts.boat_launch ?? 0) + (body.counts.fishing_access ?? 0) >= 1);
    assert.ok((body.counts.stocked_stream ?? 0) >= 1);
    assert.ok((body.counts.special_regulation ?? 0) + (body.counts.special_regulation_lake ?? 0) >= 1);
    assert.ok(bytes < BUDGET_BYTES, `${bytes} bytes`);
  });

  test('every feature is CT with a source line', async () => {
    const { body } = await sized(FISHING_FARMINGTON_TEST_BBOX, 11);
    for (const f of body.features) {
      assert.equal(f.properties.state, 'CT');
      assert.ok(f.properties.sourceNote);
      assert.ok(f.properties.href.startsWith('https://'));
    }
  });

  test('outside Connecticut is empty', async () => {
    assert.equal((await loadCtFishing({ bbox: '-75.15,40.70,-74.65,41.15', zoom: 11 })).features.length, 0);
    assert.equal((await loadCtFishing({ bbox: '-81.0,40.8,-80.6,41.1', zoom: 11 })).features.length, 0);
  });
});