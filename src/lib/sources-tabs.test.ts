import assert from 'node:assert/strict';
import test from 'node:test';
import { SOURCE_TABS, sourceTabOf } from '@/lib/sources-tabs';

test('sources page tabs: each id opens itself, anything else opens Weather', () => {
  for (const tab of SOURCE_TABS) assert.equal(sourceTabOf(tab.id), tab.id);
  assert.equal(sourceTabOf(undefined), 'weather');
  assert.equal(sourceTabOf('nope'), 'weather');
  assert.equal(sourceTabOf(['fishing', 'maps']), 'fishing');
});
