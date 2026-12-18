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
    connectionString: databaseConnectionString(connectionString),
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
