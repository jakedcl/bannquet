import { attachDatabasePool } from '@vercel/functions';
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { databaseConnectionString } from '@/db/connection';
import * as schema from './schema';

export type Database = NodePgDatabase<typeof schema>;

let pool: Pool | undefined;
let database: Database | undefined;

function resolveDatabaseUrl(): string | undefined {
  return process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
}

/** Match scripts/db-migrate.ts: local CI Postgres uses sslmode=disable with no SSL wrapper. */
function poolConnectionString(raw: string): string {
  try {
    const url = new URL(raw);
    const useSsl =
      url.searchParams.get('sslmode') !== 'disable' && url.hostname !== 'localhost' && url.hostname !== '127.0.0.1';
    return useSsl ? databaseConnectionString(raw) : raw;
  } catch {
    return databaseConnectionString(raw);
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(resolveDatabaseUrl());
}

export function getDb(): Database {
  if (database) return database;

  const connectionString = resolveDatabaseUrl();
  if (!connectionString) {
    throw new Error('DATABASE_URL or DATABASE_URL_UNPOOLED is not set');
  }

  // Fail fast instead of hanging until the function times out: a stalled
  // connection left pages stuck on their loading screen with no error.
  pool = new Pool({
    connectionString: poolConnectionString(connectionString),
    max: 5,
    connectionTimeoutMillis: 5_000,
    query_timeout: process.env.CATALOG_IMPORT === '1' ? 120_000 : 7_000,
  });
  attachDatabasePool(pool);
  database = drizzle(pool, { schema });
  return database;
}

export async function closeDb(): Promise<void> {
  await pool?.end();
  pool = undefined;
  database = undefined;
}
