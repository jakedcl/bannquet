import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { riAccessDetail, riAccessKind, riCrmcDetail } from './fishing-detail';

describe('RI DEM detail helpers', () => {
  test('access type maps ramp vs general access', () => {
    assert.equal(riAccessKind({ TYPE: 'trailer ramp' }), 'boat_launch');
    assert.equal(riAccessKind({ TYPE: 'fishing access' }), 'fishing_access');
  });
  test('access detail includes water and ramp text', () => {
    assert.ok(riAccessDetail({ Wat_Ttp: 'Fresh', RMP_CNS: 'Concrete plank ramp' }).includes('Fresh'));
    assert.ok(riCrmcDetail({ Town: 'Newport', Means_of_A: 'Path' }).includes('Newport'));
  });
});
