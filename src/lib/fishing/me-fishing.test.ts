import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { meLaunchDetail, mePfasAdvisoryDetail } from './fishing-detail';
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
