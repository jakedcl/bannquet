import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('readPlaceLiveSection uses allSettled for parallel live slice', () => {
  const src = readFileSync(new URL('./read-place-live-section.ts', import.meta.url), 'utf8');
  assert.match(src, /Promise\.allSettled/);
  assert.match(src, /readPlaceLive/);
});

test('readPlaceLive is request-memoized', () => {
  const src = readFileSync(new URL('./read-place-live.ts', import.meta.url), 'utf8');
  assert.match(src, /cache\(async function readPlaceLive/);
  assert.match(src, /Promise\.allSettled/);
});