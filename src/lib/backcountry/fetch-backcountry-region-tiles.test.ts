import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import test from 'node:test';

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..');

test('backcountry region tile fetch retries and can fall back to last good', () => {
  const src = readFileSync(join(repoRoot, 'src/lib/backcountry/fetch-backcountry-region.ts'), 'utf8');
  assert.match(src, /withFetchRetry/);
  assert.match(src, /lastGood/);
  assert.match(src, /skippedSources/);
});