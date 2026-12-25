/**
 * Refresh stored saltwater classification on catalog_entries.
 * Spot pages read `meta.salinityClass`; they do not rebuild the live GIS list.
 *
 * Preview / throwaway only. Do not run against production `main`.
 *
 * Usage: npx tsx scripts/catalog/refresh-saltwater-classification.ts
 */
import 'dotenv/config';
import { sql } from 'drizzle-orm';
import { closeDb, getDb, isDatabaseConfigured } from '@/db';
import { assembleSaltwaterRows } from '@/lib/fishing/saltwater-rows';
import { fetchSaltwaterGis } from '@/lib/fishing/saltwater-waters-gis';

async function main() {
  if (!isDatabaseConfigured()) {
    console.error('DATABASE_URL or DATABASE_URL_UNPOOLED is not set.');
    process.exit(1);
  }

  const gis = await fetchSaltwaterGis();
  if (gis.problems.length > 0) {
    console.error(`Saltwater GIS refresh aborted: ${gis.problems.join(' ')}`);
    process.exit(1);
  }

  const { rows } = assembleSaltwaterRows('all', gis.features);
  const classified = new Set(rows.map((row) => row.id));
  if (classified.size < 4) {
    console.error('Saltwater GIS refresh aborted: classified list is empty.');
    process.exit(1);
  }

  const db = getDb();
  const existing = await db.execute(sql`
    SELECT source_id
    FROM catalog_entries
    WHERE kind = 'saltwater_spot'
      AND (source_id LIKE 'shore-%' OR source_id ~ '^[a-z]{2}f-')
  `);
  const catalogIds = (existing.rows as { source_id: string | null }[])
    .map((row) => row.source_id)
    .filter((id): id is string => Boolean(id));

  for (const prefix of ['njf', 'ctf', 'maf', 'mef', 'rif'] as const) {
    const catalogHasPrefix = catalogIds.some((id) => id.startsWith(`${prefix}-`));
    const classifiedHasPrefix = [...classified].some((id) => id.startsWith(`${prefix}-`));
    if (catalogHasPrefix && !classifiedHasPrefix) {
      console.error(`Saltwater GIS refresh aborted: ${prefix} catalog rows exist but GIS classified none.`);
      process.exit(1);
    }
  }

  let saltwater = 0;
  let freshwater = 0;
  for (const id of catalogIds) {
    const salinityClass = classified.has(id) ? 'saltwater' : 'freshwater';
    await db.execute(sql`
      UPDATE catalog_entries
      SET meta = coalesce(meta, '{}'::jsonb) || jsonb_build_object('salinityClass', ${salinityClass}::text),
          updated_at = now()
      WHERE kind = 'saltwater_spot' AND source_id = ${id}
    `);
    if (salinityClass === 'saltwater') saltwater += 1;
    else freshwater += 1;
  }

  const missing = [...classified].filter((id) => !catalogIds.includes(id));
  console.log(
    JSON.stringify(
      {
        classified: classified.size,
        catalogGisAndShore: catalogIds.length,
        markedSaltwater: saltwater,
        markedFreshwater: freshwater,
        classifiedMissingFromCatalog: missing.length,
        missingSample: missing.slice(0, 10),
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await closeDb();
  });
