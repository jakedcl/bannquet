import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { loadJournal } from './db-migrate';

test('every drizzle/*.sql file is in the journal, in order, with increasing timestamps', () => {
  const files = readdirSync('drizzle').filter((f) => f.endsWith('.sql')).map((f) => f.slice(0, -4)).sort();
  const journal = loadJournal();
  assert.deepEqual(journal.map((m) => m.entry.tag), files);
  for (let i = 1; i < journal.length; i++) {
    assert.ok(journal[i].entry.when > journal[i - 1].entry.when, `${journal[i].entry.tag} timestamp must increase`);
  }
});

test('migration hashes are unique', () => {
  const hashes = loadJournal().map((m) => m.hash);
  assert.equal(new Set(hashes).size, hashes.length);
});
