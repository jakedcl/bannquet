import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCommandSearchStaticCatalog } from './command-search-static';

test('static command search catalog has mountains, stations and pages without I/O', () => {
  const items = buildCommandSearchStaticCatalog();
  assert.ok(items.length > 200);
  assert.ok(items.some((row) => row.category === 'pages' && row.href === '/'));
  assert.ok(items.some((row) => row.category === 'pages' && (row.href === '/' || row.href.includes('tab=stations'))));
  assert.ok(items.some((row) => row.category === 'mountains'));
  assert.ok(items.some((row) => row.category === 'stations'));
  assert.ok(items.some((row) => row.category === 'cameras'));
  assert.ok(items.some((row) => row.category === 'freshwater' && row.href.startsWith('/fishing/')));
  assert.ok(items.some((row) => row.category === 'saltwater'));
});