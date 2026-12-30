import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

const FORBIDDEN = [
  'loadFreshwaterSpotRowsFromCatalog',
  'loadCommandSearchIndex',
  'loadFreshwaterBoard',
  'loadSaltwaterPlacesPayload',
  'public-reads',
  'community-lists',
  'src/lib/posts',
  "from '@/lib/posts'",
  'search_vector',
  'BANNQUET_CATALOG_DIRECT',
];

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

test('MCP files do not import forbidden loaders or mention search_vector', () => {
  const roots = [join(process.cwd(), 'src/lib/mcp'), join(process.cwd(), 'src/app/api/mcp')];
  const files = roots.flatMap((root) => walk(root)).filter((file) => file.endsWith('.ts') && !file.endsWith('.test.ts'));
  assert.ok(files.length > 0);
  for (const file of files) {
    const text = readFileSync(file, 'utf8');
    for (const needle of FORBIDDEN) {
      assert.equal(text.includes(needle), false, `${file} mentions ${needle}`);
    }
  }
});
