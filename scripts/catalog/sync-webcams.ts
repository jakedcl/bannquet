/**
 * Upsert webcams from `config/mountain-weather/webcams.json` into catalog_webcams,
 * catalog_places, and catalog_entries. Never deletes rows — cameras only in the DB stay.
 *
 * Runs automatically before `npm run build` when DATABASE_URL is set (Vercel preview/production).
 */
import 'dotenv/config';
import { notInArray, sql } from 'drizzle-orm';
import { catalogEntries, catalogPlaces, catalogWebcams } from '@/db/schema';
import { getDb, closeDb, isDatabaseConfigured } from '@/db';
import { webcamRowFromDef } from '@/lib/catalog/load-webcams';
import { webcamsFromFiles } from '@/lib/mountain-weather/webcams-from-files';
import { webcamPagePath } from '@/lib/mountain-weather/webcam-links';
import { mapOpenHref } from '@/lib/maps/map-hub-search';

async function main() {
  if (!isDatabaseConfigured()) {
    console.log('catalog:sync-webcams skipped (no DATABASE_URL)');
    return;
  }

  const db = getDb();
  const cams = webcamsFromFiles();
  const now = new Date();
  let webcamRows = 0;
  let placeRows = 0;
  let entryRows = 0;

  for (const cam of cams) {
    const row = webcamRowFromDef(cam, now);
    await db
      .insert(catalogWebcams)
      .values(row)
      .onConflictDoUpdate({
        target: catalogWebcams.id,
        set: {
          name: row.name,
          operator: row.operator,
          hostCredit: row.hostCredit,
          terms: row.terms,
          termsNote: row.termsNote,
          presentation: row.presentation,
          viewUrl: row.viewUrl,
          embedUrl: row.embedUrl,
          stillUrl: row.stillUrl,
          stillCredit: row.stillCredit,
          sourceId: row.sourceId,
          kind: row.kind,
          state: row.state,
          elevationFt: row.elevationFt,
          about: row.about,
          lat: row.lat,
          lng: row.lng,
          placeIds: row.placeIds,
          excludePlaceIds: row.excludePlaceIds,
          stationIds: row.stationIds,
          dynamic: row.dynamic,
          catalogOnly: row.catalogOnly,
          onDemand: row.onDemand,
          updatedAt: now,
        },
      });
    webcamRows += 1;

    const placeId = `webcam:${cam.id}`;
    const lat = cam.lat;
    const lng = cam.lon;
    await db
      .insert(catalogPlaces)
      .values({
        id: placeId,
        name: cam.name,
        lat: typeof lat === 'number' ? lat : null,
        lng: typeof lng === 'number' ? lng : null,
        elevationFt: cam.elevationFt,
        state: cam.state?.toLowerCase() ?? null,
        region: cam.state || cam.operator,
        terrain: 'land',
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: catalogPlaces.id,
        set: {
          name: cam.name,
          lat: typeof lat === 'number' ? lat : null,
          lng: typeof lng === 'number' ? lng : null,
          elevationFt: cam.elevationFt,
          region: cam.state || cam.operator,
          updatedAt: now,
        },
      });
    placeRows += 1;

    const href = webcamPagePath(cam.id);
    const mapHref =
      typeof lat === 'number' && typeof lng === 'number'
        ? mapOpenHref('weather', lat, lng, `webcam:${cam.id}`)
        : null;
    const entryId = `webcam:${cam.id}`;
    const search = [cam.name, cam.id, cam.state, cam.operator, 'webcam', 'weather']
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    await db
      .insert(catalogEntries)
      .values({
        id: entryId,
        placeId,
        kind: 'webcam',
        slug: cam.id,
        name: cam.name,
        href,
        mapHref,
        sourceId: cam.id,
        tags: [],
        meta: { catalogOnly: cam.catalogOnly === true, stillUrl: cam.stillUrl },
        searchText: search,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: catalogEntries.id,
        set: {
          name: cam.name,
          href,
          mapHref,
          meta: { catalogOnly: cam.catalogOnly === true, stillUrl: cam.stillUrl },
          searchText: search,
          updatedAt: now,
        },
      });
    entryRows += 1;
  }

  const jsonIds = cams.map((c) => c.id);
  const dbOnlyRow =
    jsonIds.length > 0
      ? await db
          .select({ n: sql<number>`count(*)::int` })
          .from(catalogWebcams)
          .where(notInArray(catalogWebcams.id, jsonIds))
      : await db.select({ n: sql<number>`count(*)::int` }).from(catalogWebcams);
  const dbOnly = dbOnlyRow[0]?.n ?? 0;

  console.log(
    `catalog:sync-webcams upserted ${webcamRows} from JSON; ${dbOnly} camera row(s) in DB only (left unchanged)`,
  );
  await closeDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});