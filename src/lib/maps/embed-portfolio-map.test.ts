import assert from 'node:assert/strict';
import test from 'node:test';
import { formatEmbedLastUpdated } from './embed-portfolio-map';

test('formatEmbedLastUpdated handles fresh and missing readings', () => {
  const now = Date.parse('2026-12-17T18:00:00.000Z');
  assert.match(formatEmbedLastUpdated(null, now), /waiting for a live reading/);
  assert.equal(formatEmbedLastUpdated('2026-12-17T17:59:30.000Z', now), 'Last updated just now');
  assert.equal(formatEmbedLastUpdated('2026-12-17T17:30:00.000Z', now), 'Last updated 30 min ago');
});