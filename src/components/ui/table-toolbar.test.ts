import assert from 'node:assert/strict';
import test from 'node:test';
import { formatTableCount } from '@/components/ui/TableToolbar';

test('formatTableCount', () => {
  assert.equal(formatTableCount(0), 'No results');
  assert.equal(formatTableCount(1), '1 result');
  assert.equal(formatTableCount(42), '42 results');
  assert.equal(formatTableCount(3, 10), '3 of 10');
  assert.equal(formatTableCount(10, 10), '10 results');
});