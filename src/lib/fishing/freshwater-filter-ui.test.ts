import assert from 'node:assert/strict';
import test from 'node:test';
import {
  freshwaterDefaultSort,
  readFreshwaterSortToggle,
  showWaterTypeKindPills,
} from '@/lib/fishing/freshwater-filter-ui';

test('kind pills only on the all-types tab when multiple kinds exist', () => {
  assert.equal(showWaterTypeKindPills('all', 3), true);
  assert.equal(showWaterTypeKindPills('rivers', 3), false);
  assert.equal(showWaterTypeKindPills('all', 1), false);
});

test('sort toggle maps to table default sort per layout', () => {
  assert.deepEqual(freshwaterDefaultSort('summary', 'name'), { id: 'name', dir: 'asc' });
  assert.deepEqual(freshwaterDefaultSort('summary', 'status'), { id: 'status', dir: 'asc' });
  assert.deepEqual(freshwaterDefaultSort('River', 'status'), { id: 'verdict', dir: 'asc' });
  assert.equal(readFreshwaterSortToggle('status'), 'status');
  assert.equal(readFreshwaterSortToggle('nope'), 'name');
});