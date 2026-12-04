import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { test } from 'node:test';
import { loadJournal, splitStatements } from './db-migrate';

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

test('splitStatements keeps DO $$ blocks and quoted semicolons whole', () => {
  const parts = splitStatements(`-- note; with semicolon
DO $$ BEGIN
  ALTER TYPE t ADD VALUE IF NOT EXISTS 'x';
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE a (b text DEFAULT 'a;b');
CREATE INDEX i ON a (b);`);
  assert.equal(parts.length, 3);
  assert.match(parts[0], /END \$\$/);
  assert.match(parts[1], /'a;b'/);
});

test('every ADD VALUE migration splits into statements', () => {
  for (const m of loadJournal()) {
    if (/ADD\s+VALUE/i.test(m.sql)) assert.ok(splitStatements(m.sql).length >= 1, m.entry.tag);
  }
});
