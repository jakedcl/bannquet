#!/usr/bin/env tsx
/**
 * One-time import of old adkmap pins (data/adk-pins/deep-match.csv, verdict not_on_map).
 *
 * Dry run (default): npx tsx scripts/import-adk-pins.ts
 * Write preview DB:  npx tsx scripts/import-adk-pins.ts --write --handle jakedcl
 * Emit SQL only:    npx tsx scripts/import-adk-pins.ts --sql data/adk-pins/import.sql
 *
 * Apply drizzle/0032_pins_adk_import.sql by hand before --write or running import.sql.
 * After import, delete this script and data/adk-pins/import.sql if you want a lean repo.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { sql } from 'drizzle-orm';
import { closeDb, getDb, isDatabaseConfigured } from '@/db';
import {
  ADK_IMPORT_SOURCE,
  buildAdkImportSql,
  countAdkImportsByType,
  loadAdkImportPlan,
  type AdkImportPin,
} from '@/lib/adk-pins-import';

function args() {
  const argv = process.argv.slice(2);
  const valueOf = (flag: string) => {
    const at = argv.indexOf(flag);
    return at >= 0 ? argv[at + 1] : undefined;
  };
  return {
    write: argv.includes('--write'),
    handle: valueOf('--handle')?.replace(/^@/, '').toLowerCase() ?? 'jakedcl',
    sqlOut: valueOf('--sql'),
  };
}

async function findUserId(handle: string): Promise<string | null> {
  const result = await getDb().execute(sql`
    select id from users where lower(handle) = lower(${handle}) limit 1
  `);
  const rows = Array.isArray(result) ? result : (result as { rows?: Record<string, unknown>[] }).rows ?? [];
  const id = rows[0]?.id;
  return id != null ? String(id) : null;
}

async function insertPin(userId: string, pin: AdkImportPin): Promise<boolean> {
  const inserted = await getDb().execute(sql`
    insert into pins (kind, point, title, note, created_by, source, external_id, import_type)
    values (
      ${pin.kind}::pin_kind,
      ST_SetSRID(ST_MakePoint(${pin.lng}, ${pin.lat}), 4326)::geography,
      ${pin.title},
      ${pin.note},
      ${userId},
      ${ADK_IMPORT_SOURCE},
      ${pin.externalId},
      ${pin.importType}
    )
    on conflict (source, external_id) where source is not null and external_id is not null
    do nothing
    returning id
  `);
  const rows = Array.isArray(inserted) ? inserted : (inserted as { rows?: unknown[] }).rows ?? [];
  return rows.length > 0;
}

async function main() {
  const { write, handle, sqlOut } = args();
  const { pins, skipped } = loadAdkImportPlan();
  const byType = countAdkImportsByType(pins);

  console.log(`[adk-pins] import candidates=${pins.length}`);
  console.log(`[adk-pins] by type: ${[...Object.entries(byType)].map(([k, n]) => `${k} ${n}`).join(', ')}`);
  console.log(`[adk-pins] csv verdicts: ${[...Object.entries(skipped)].map(([k, n]) => `${k} ${n}`).join(', ')}`);

  if (sqlOut) {
    const path = resolve(sqlOut);
    writeFileSync(path, `${buildAdkImportSql(pins, handle)}\n`, 'utf8');
    console.log(`[adk-pins] wrote ${path}`);
  }

  if (!write) {
    console.log('Dry run only. Pass --write (preview DATABASE_URL) or --sql <path> for SQL.');
    return;
  }

  if (!isDatabaseConfigured()) throw new Error('--write needs DATABASE_URL (preview branch only).');
  const userId = await findUserId(handle);
  if (!userId) throw new Error(`No user with handle @${handle}`);

  let added = 0;
  for (const pin of pins) {
    if (await insertPin(userId, pin)) added += 1;
  }
  console.log(`[adk-pins] inserted=${added} skipped=${pins.length - added} for @${handle}`);
  console.log('[adk-pins] Map cache tag bumps on the next pin write in the app, or redeploy preview.');
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closeDb());