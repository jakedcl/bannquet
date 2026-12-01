import assert from 'node:assert/strict';
import test from 'node:test';
import { peakHikerCountsFromRows } from './summits';
import { formatHikedBy } from '@/components/peaks/PeaksTable';

test('peak hiker counts ignore invalid rows', () => {
  const counts = peakHikerCountsFromRows([
    { peak_slug: 'adk46_marcy', hikers: 4 },
    { peak_slug: '', hikers: 1 },
    { peak_slug: 'nh48_washington', hikers: null },
    { peak_slug: 'vt_mansfield', hikers: 0 },
  ]);
  assert.equal(counts.get('adk46_marcy'), 4);
  assert.equal(counts.get('vt_mansfield'), 0);
  assert.equal(counts.has('nh48_washington'), false);
});

test('hiked-by column shows a dash at zero', () => {
  assert.equal(formatHikedBy(0), '—');
  assert.equal(formatHikedBy(3), '3');
});