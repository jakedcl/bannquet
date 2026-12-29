import assert from 'node:assert/strict';
import test from 'node:test';
import { dedupePageSourceRowsForTags, pageSourceBriefName } from '@/lib/mountain-weather/page-source-display';
import type { PageSourceRow } from '@/lib/mountain-weather/page-sources';

function row(key: string, at: string | null): PageSourceRow {
  return {
    key,
    tab: 'snow',
    name: key,
    product: null,
    org: 'National Weather Service Gray',
    status: 'ok',
    at,
    href: 'https://example.com',
  };
}

test('dedupePageSourceRowsForTags keeps one AVG tag', () => {
  const out = dedupePageSourceRowsForTags([row('avg-0', '2026-01-01T12:00:00Z'), row('avg-1', '2026-01-02T12:00:00Z')]);
  assert.equal(out.length, 1);
  assert.equal(pageSourceBriefName(out[0]), 'NWS AVG');
  assert.equal(out[0].key, 'avg-1');
});