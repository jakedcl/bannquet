import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

function read(rel: string): string {
  return readFileSync(join(root, rel), 'utf8');
}

test('shared command search uses cached public community slices and omits posts', () => {
  const dynamic = read('src/lib/command-search-dynamic.ts');
  assert.match(dynamic, /listMembersCached/);
  assert.match(dynamic, /listPhotosForCommandSearchCached/);
  assert.doesNotMatch(dynamic, /listApprovedMembers/);
  assert.doesNotMatch(dynamic, /listPhotosForCommandSearch\(/);
  assert.doesNotMatch(dynamic, /listPostsCached|loadCommandSearchMemberItems|\/posts\//);
});

test('signed-in search merges member posts only after the viewer is known', () => {
  const route = read('src/app/api/search/route.ts');
  const loader = route.slice(route.indexOf('async function loadSearchIndexForViewer'));
  assert.match(loader, /loadCommandSearchIndex\(\)/);
  assert.match(loader, /if \(viewer\?\.id\)/);
  const viewerAt = loader.indexOf('if (viewer?.id)');
  const signedOutAt = loader.indexOf('return { items: commandItemsToMergedSearchIndex(commandItems), private: false }');
  assert.ok(viewerAt >= 0 && signedOutAt > viewerAt);
  assert.match(loader.slice(viewerAt, signedOutAt), /loadCommandSearchMemberItems\(\)/);
  assert.doesNotMatch(loader.slice(0, viewerAt), /loadCommandSearchMemberItems/);
  assert.doesNotMatch(loader.slice(signedOutAt), /loadCommandSearchMemberItems/);
});
