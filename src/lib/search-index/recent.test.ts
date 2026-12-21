import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeRecentSearchEntries, type RecentSearchEntry } from '@/lib/search-index/recent';

const at = (query: string, ms: number): RecentSearchEntry => ({ query, at: ms });

test('mergeRecentSearchEntries is case-insensitive', () => {
  const next = mergeRecentSearchEntries([at('Marcy', 1)], 'marcy', 2);
  assert.equal(next.length, 1);
  assert.equal(next[0]!.query, 'marcy');
});

test('mergeRecentSearchEntries drops shorter prefixes when a longer query arrives', () => {
  const next = mergeRecentSearchEntries([at('ALGO', 1), at('ALGON', 2)], 'Algonquin Peak', 3);
  assert.deepEqual(
    next.map((row) => row.query),
    ['Algonquin Peak'],
  );
});

test('mergeRecentSearchEntries keeps longer existing when a shorter prefix is pushed', () => {
  const next = mergeRecentSearchEntries([at('Algonquin Peak', 1)], 'ALGONQUIN P', 2);
  assert.deepEqual(
    next.map((row) => row.query),
    ['Algonquin Peak'],
  );
});