/**
 * Versioned, repeatable migration runner for drizzle/*.sql.
 *
 *   npm run db:migrate -- --yes              apply every migration not yet recorded
 *   npm run db:migrate -- --status           show applied / pending, change nothing
 *   npm run db:migrate -- --baseline <tag> --yes
 *                                            record every migration up to <tag> as applied
 *                                            WITHOUT running its SQL (for databases whose
 *                                            history was applied by hand)
 *
 * Why not plain `drizzle-kit migrate`? It only compares the newest recorded timestamp, so on
 * databases migrated by hand it would replay old files (some contain data inserts). This runner
 * tracks each file by content hash in the same `drizzle.__drizzle_migrations` table, so it
 * stays compatible with drizzle-kit, and it only ever applies what is missing.
 *
 * Target: DATABASE_URL_UNPOOLED, else DATABASE_URL (from the environment, .env.local, .env).
 * Never point this at production `main` outside the documented, approved flow
 * (docs/environments.md).
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { config } from 'dotenv';
import { Client } from 'pg';
import { databaseConnectionString } from '../src/db/connection';

config({ path: '.env.local', quiet: true });
config({ path: '.env', quiet: true });

type JournalEntry = { idx: number; when: number; tag: string };

export function loadJournal(dir = 'drizzle'): { entry: JournalEntry; sql: string; hash: string }[] {
  const journal = JSON.parse(readFileSync(path.join(dir, 'meta', '_journal.json'), 'utf8')) as {
    entries: JournalEntry[];
  };
  return journal.entries.map((entry, i) => {
    if (entry.idx !== i) throw new Error(`Journal idx ${entry.idx} is out of order at position ${i}`);
    if (!entry.tag.startsWith(String(i).padStart(4, '0') + '_')) {
      throw new Error(`Journal entry ${entry.tag} does not match its idx ${i}`);
    }
    const sql = readFileSync(path.join(dir, `${entry.tag}.sql`), 'utf8');
    // Same hash drizzle-kit uses, so rows written by either tool are interchangeable.
    return { entry, sql, hash: createHash('sha256').update(sql).digest('hex') };
  });
}

/** Split SQL into statements on `;`, ignoring semicolons inside `$$ ... $$` blocks, strings and comments. */
export function splitStatements(sql: string): string[] {
  const out: string[] = [];
  let cur = '';
  let i = 0;
  let inDollar = false;
  while (i < sql.length) {
    const rest = sql.slice(i);
    if (!inDollar && rest.startsWith('--')) {
      const end = rest.indexOf('\n');
      const len = end < 0 ? rest.length : end;
      cur += rest.slice(0, len);
      i += len;
    } else if (!inDollar && sql[i] === "'") {
      let j = i + 1;
      while (j < sql.length && !(sql[j] === "'" && sql[j + 1] !== "'")) j += sql[j] === "'" ? 2 : 1;
      cur += sql.slice(i, j + 1);
      i = j + 1;
    } else if (rest.startsWith('$$')) {
      inDollar = !inDollar;
      cur += '$$';
      i += 2;
    } else if (!inDollar && sql[i] === ';') {
      if (cur.trim()) out.push(cur);
      cur = '';
      i += 1;
    } else {
      cur += sql[i];
      i += 1;
    }
  }
  if (cur.trim()) out.push(cur);
  // Drop chunks that are only comments.
  return out.filter((s) => s.split('\n').some((l) => l.trim() && !l.trim().startsWith('--')));
}

function args() {
  const a = process.argv.slice(2);
  const baselineAt = a.indexOf('--baseline');
  return {
    yes: a.includes('--yes'),
    status: a.includes('--status'),
    baseline: baselineAt >= 0 ? a[baselineAt + 1] : undefined,
  };
}

async function main() {
  const opts = args();
  const raw = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!raw) throw new Error('Set DATABASE_URL_UNPOOLED or DATABASE_URL.');
  if (process.env.VERCEL_ENV === 'production') {
    throw new Error('Refusing to run migrations from a Vercel production environment.');
  }
  const url = new URL(raw);
  const target = `${url.hostname}${url.pathname}`;
  const migrations = loadJournal();

  const useSsl = url.searchParams.get('sslmode') !== 'disable' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1';
  const client = new Client({
    connectionString: useSsl ? databaseConnectionString(raw) : raw,
  });
  await client.connect();
  try {
    await client.query('CREATE SCHEMA IF NOT EXISTS drizzle');
    await client.query(
      'CREATE TABLE IF NOT EXISTS drizzle.__drizzle_migrations (id SERIAL PRIMARY KEY, hash text NOT NULL, created_at bigint)',
    );
    const done = new Set<string>(
      (await client.query<{ hash: string }>('SELECT hash FROM drizzle.__drizzle_migrations')).rows.map((r) => r.hash),
    );
    const pending = migrations.filter((m) => !done.has(m.hash));
    console.log(`Target: ${target}`);
    console.log(`${migrations.length - pending.length} recorded, ${pending.length} pending.`);

    if (opts.status) {
      for (const m of pending) console.log(`  pending  ${m.entry.tag}`);
      return;
    }
    if (!opts.yes) {
      throw new Error(`Add --yes to confirm you want to change ${target}.`);
    }

    if (opts.baseline) {
      const last = migrations.findIndex((m) => m.entry.tag.startsWith(opts.baseline!));
      if (last < 0) throw new Error(`No migration matches --baseline ${opts.baseline}`);
      await client.query('BEGIN');
      for (const m of migrations.slice(0, last + 1)) {
        if (done.has(m.hash)) continue;
        await client.query('INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ($1, $2)', [m.hash, m.entry.when]);
        console.log(`  baselined ${m.entry.tag} (SQL not run)`);
      }
      await client.query('COMMIT');
      return;
    }

    for (const m of pending) {
      // Postgres will not let a new enum value be used in the transaction that adds it
      // (0023 adds `requested` and indexes on it), so files with ADD VALUE run statement by
      // statement without a wrapping transaction. Everything else is all-or-nothing.
      const transactional = !/ADD\s+VALUE/i.test(m.sql);
      if (transactional) await client.query('BEGIN');
      try {
        const chunks = m.sql.split('--> statement-breakpoint');
        for (const chunk of chunks) {
          if (!chunk.trim()) continue;
          // Transactional files go to Postgres as written; the others one statement at a time.
          for (const stmt of transactional ? [chunk] : splitStatements(chunk)) await client.query(stmt);
        }
        await client.query('INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ($1, $2)', [m.hash, m.entry.when]);
        if (transactional) await client.query('COMMIT');
        console.log(`  applied  ${m.entry.tag}${transactional ? '' : ' (no transaction: enum ADD VALUE)'}`);
      } catch (err) {
        if (transactional) await client.query('ROLLBACK');
        const note = transactional ? 'rolled back' : 'NOT rolled back (enum ADD VALUE file); check what was applied, fix the cause, then re-run';
        throw new Error(`Migration ${m.entry.tag} failed and was ${note}: ${(err as Error).message}`);
      }
    }
    console.log('Done.');
  } finally {
    await client.end();
  }
}

if (process.argv[1] && /db-migrate\.ts$/.test(process.argv[1])) {
  main().catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
