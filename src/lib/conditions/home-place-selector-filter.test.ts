import assert from 'node:assert/strict';
import test from 'node:test';
import { homePlaceRowMatchesFilter } from '@/lib/conditions/home-place-selector-filter';
import { normalizeSearchText } from '@/lib/site-search';

const washington = {
  name: 'Mount Washington',
  stateName: 'New Hampshire',
  sectionTitle: 'Whites',
  kind: 'mountain' as const,
};

const algonquin = {
  name: 'Algonquin Peak',
  stateName: 'New York',
  sectionTitle: 'Adirondacks',
  kind: 'mountain' as const,
};

test('recent filter uses query and kind like all places', () => {
  const q = normalizeSearchText('washing');
  assert.equal(homePlaceRowMatchesFilter(washington, 'all', q), true);
  assert.equal(homePlaceRowMatchesFilter(algonquin, 'all', q), false);
  assert.equal(homePlaceRowMatchesFilter(washington, 'freshwater', q), false);
});