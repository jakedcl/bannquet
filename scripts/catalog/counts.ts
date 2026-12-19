/**
 * Print catalog row counts (for preview verification). Requires DATABASE_URL.
 */
import 'dotenv/config';
import { sql } from 'drizzle-orm';
import { catalogEntries, catalogMountainPeaks, catalogPlaces, catalogPoi } from '@/db/schema';
import { closeDb, getDb, isDatabaseConfigured } from '@/db';

async function main() {
  if (!isDatabaseConfigured()) {
    console.error('DATABASE_URL is not set.');
    process.exit(1);
  }
  const db = getDb();
  const byKind = await db.execute(sql`
    SELECT kind, count(*)::int AS n FROM catalog_entries GROUP BY 1 ORDER BY 1
  `);
  const places = await db.select({ n: sql<number>`count(*)::int` }).from(catalogPlaces);
  const poi = await db.select({ n: sql<number>`count(*)::int` }).from(catalogPoi);
  const peaks = await db.select({ n: sql<number>`count(*)::int` }).from(catalogMountainPeaks);
  const entries = await db.select({ n: sql<number>`count(*)::int` }).from(catalogEntries);

  console.log('catalog_places', places[0]?.n ?? 0);
  console.log('catalog_entries', entries[0]?.n ?? 0);
  console.log('catalog_poi', poi[0]?.n ?? 0);
  console.log('catalog_mountain_peaks', peaks[0]?.n ?? 0);
  console.log('catalog_entries by kind:');
  for (const row of byKind.rows as { kind: string; n: number }[]) {
    console.log(`  ${row.kind}: ${row.n}`);
  }
  await closeDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});