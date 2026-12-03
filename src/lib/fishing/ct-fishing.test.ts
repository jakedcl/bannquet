import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { ctFmaRegulation, ctLaunchKind, ctStockedStreamDetail } from './fishing-detail';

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
