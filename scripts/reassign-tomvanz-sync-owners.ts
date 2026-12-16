#!/usr/bin/env tsx
/**
 * One-off fix for tomvanz-synced rows imported before per-pilot owner attribution.
 *
 * Dry run (default):  npx tsx scripts/reassign-tomvanz-sync-owners.ts
 * Apply on preview:   npx tsx scripts/reassign-tomvanz-sync-owners.ts --apply
 *
 * Requires DATABASE_URL (preview branch for local dev). Do not run --apply against production
 * without Jake's review.
 */
import { closeDb } from '@/db';
import {
  formatMigrationPlan,
  runLegacyOwnerMigration,
} from '@/lib/tomvanz-sync/legacy-owner-migration';

const apply = process.argv.includes('--apply');

async function main() {
  const plan = await runLegacyOwnerMigration(apply);
  console.log(formatMigrationPlan(plan));
  if (!apply) {
    console.log('');
    console.log('No database changes (dry run). Pass --apply to execute on the connected database.');
  } else {
    console.log('');
    console.log('[tomvanz-owner-migration] applied.');
  }
  await closeDb();
}

main().catch(async (error) => {
  console.error(error instanceof Error ? error.message : error);
  await closeDb();
  process.exitCode = 1;
});