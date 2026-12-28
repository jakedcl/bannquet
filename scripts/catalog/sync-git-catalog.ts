/**
 * Copy git places, challenges, and POI into Postgres when the git fingerprint changes.
 * Deletes only the rows of retired places (`retiredCatalogRows`) — other rows that exist only in the database stay.
 *
 * Skips a blob or row whose stored repo fingerprint still matches git, so a hand edit
 * in Postgres survives deploy until the matching git source changes.
 * Runs automatically before `npm run build` when DATABASE_URL is set.
 */
import 'dotenv/config';
import { and, eq, inArray } from 'drizzle-orm';
import {
  catalogBlobs,
  catalogEntries,
  catalogMountainPeaks,
  catalogPeakPairs,
  catalogPlaces,
  catalogPoi,
} from '@/db/schema';
import { closeDb, getDb, isDatabaseConfigured } from '@/db';
import {
  buildGitCatalogSyncSeed,
  entryFingerprintPayload,
  mountainPeakFingerprintPayload,
  poiFingerprintPayload,
  retiredCatalogRows,
} from '@/lib/catalog/git-catalog-sync-seed';
import { decideGitSync, gitRepoFingerprint } from '@/lib/catalog/git-repo-fingerprint';
import type { CatalogSeedEntry, CatalogSeedPlace, CatalogSeedPoi } from '@/lib/catalog/seed-types';

type Counts = { upserted: number; inserted: number; backfilled: number; skipped: number };

function emptyCounts(): Counts {
  return { upserted: 0, inserted: 0, backfilled: 0, skipped: 0 };
}

function bump(counts: Counts, decision: ReturnType<typeof decideGitSync>) {
  if (decision === 'insert') counts.inserted += 1;
  else if (decision === 'upsert') counts.upserted += 1;
  else if (decision === 'backfill') counts.backfilled += 1;
  else counts.skipped += 1;
}

async function upsertPlace(place: CatalogSeedPlace, now: Date) {
  const db = getDb();
  await db
    .insert(catalogPlaces)
    .values({ ...place, updatedAt: now })
    .onConflictDoUpdate({
      target: catalogPlaces.id,
      set: {
        name: place.name,
        lat: place.lat,
        lng: place.lng,
        elevationFt: place.elevationFt,
        state: place.state,
        region: place.region,
        terrain: place.terrain,
        updatedAt: now,
      },
    });
}

async function upsertEntry(entry: CatalogSeedEntry, fingerprint: string, now: Date) {
  const db = getDb();
  const values = {
    id: entry.id,
    placeId: entry.placeId,
    kind: entry.kind,
    slug: entry.slug,
    name: entry.name,
    href: entry.href,
    mapHref: entry.mapHref,
    sourceId: entry.sourceId,
    tags: entry.tags,
    meta: entry.meta,
    searchText: entry.searchText,
    repoFingerprint: fingerprint,
    updatedAt: now,
  };
  await db
    .insert(catalogEntries)
    .values(values)
    .onConflictDoUpdate({
      target: catalogEntries.id,
      set: {
        placeId: values.placeId,
        slug: values.slug,
        name: values.name,
        href: values.href,
        mapHref: values.mapHref,
        sourceId: values.sourceId,
        tags: values.tags,
        meta: values.meta,
        searchText: values.searchText,
        repoFingerprint: fingerprint,
        updatedAt: now,
      },
    });
}

async function upsertPoi(poi: CatalogSeedPoi, fingerprint: string) {
  const db = getDb();
  await db
    .insert(catalogPoi)
    .values({ ...poi, repoFingerprint: fingerprint })
    .onConflictDoUpdate({
      target: catalogPoi.placeId,
      set: {
        kind: poi.kind,
        sectionId: poi.sectionId,
        sectionTitle: poi.sectionTitle,
        href: poi.href,
        state: poi.state,
        stateName: poi.stateName,
        lists: poi.lists,
        peakHref: poi.peakHref,
        hasForecast: poi.hasForecast,
        isBase: poi.isBase,
        displayName: poi.displayName,
        repoFingerprint: fingerprint,
      },
    });
}

async function main() {
  if (!isDatabaseConfigured()) {
    console.log('catalog:sync-git-catalog skipped (no DATABASE_URL)');
    return;
  }

  const db = getDb();
  const seed = buildGitCatalogSyncSeed();
  const now = new Date();
  const blobCounts = emptyCounts();
  const mountainCounts = emptyCounts();
  const peakCounts = emptyCounts();
  const mountainPeakCounts = emptyCounts();
  const poiCounts = emptyCounts();
  const waterCounts = emptyCounts();

  const blobKeys = seed.blobs.map((blob) => blob.key);
  const existingBlobs =
    blobKeys.length > 0
      ? await db
          .select({
            key: catalogBlobs.key,
            data: catalogBlobs.data,
            repoFingerprint: catalogBlobs.repoFingerprint,
          })
          .from(catalogBlobs)
          .where(inArray(catalogBlobs.key, blobKeys))
      : [];
  const blobByKey = new Map(existingBlobs.map((row) => [row.key, row]));

  for (const blob of seed.blobs) {
    const existing = blobByKey.get(blob.key);
    const decision = decideGitSync({
      gitFingerprint: blob.fingerprint,
      storedFingerprint: existing?.repoFingerprint,
      rowExists: Boolean(existing),
      dbFingerprint: existing ? gitRepoFingerprint(existing.data) : null,
    });
    bump(blobCounts, decision);
    if (decision === 'skip') continue;
    if (decision === 'backfill') {
      await db.update(catalogBlobs).set({ repoFingerprint: blob.fingerprint }).where(eq(catalogBlobs.key, blob.key));
      continue;
    }
    await db
      .insert(catalogBlobs)
      .values({
        key: blob.key,
        data: blob.data as Record<string, unknown>,
        repoFingerprint: blob.fingerprint,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: catalogBlobs.key,
        set: {
          data: blob.data as Record<string, unknown>,
          repoFingerprint: blob.fingerprint,
          updatedAt: now,
        },
      });
  }

  const mountainEntryIds = seed.mountainEntries.map((entry) => entry.id);
  const peakEntryIds = seed.peakEntries.map((entry) => entry.id);
  const entryIds = [...mountainEntryIds, ...peakEntryIds];
  const existingEntries =
    entryIds.length > 0
      ? await db
          .select({
            id: catalogEntries.id,
            placeId: catalogEntries.placeId,
            kind: catalogEntries.kind,
            slug: catalogEntries.slug,
            name: catalogEntries.name,
            href: catalogEntries.href,
            mapHref: catalogEntries.mapHref,
            sourceId: catalogEntries.sourceId,
            tags: catalogEntries.tags,
            meta: catalogEntries.meta,
            searchText: catalogEntries.searchText,
            repoFingerprint: catalogEntries.repoFingerprint,
          })
          .from(catalogEntries)
          .where(inArray(catalogEntries.id, entryIds))
      : [];
  const entryById = new Map(existingEntries.map((row) => [row.id, row]));

  const placeIds = [
    ...new Set([
      ...seed.mountainPlaces.map((place) => place.id),
      ...seed.poi.map((row) => row.placeId),
    ]),
  ];
  const existingPlaces =
    placeIds.length > 0
      ? await db
          .select({
            id: catalogPlaces.id,
            name: catalogPlaces.name,
            lat: catalogPlaces.lat,
            lng: catalogPlaces.lng,
            elevationFt: catalogPlaces.elevationFt,
            state: catalogPlaces.state,
            region: catalogPlaces.region,
            terrain: catalogPlaces.terrain,
          })
          .from(catalogPlaces)
          .where(inArray(catalogPlaces.id, placeIds))
      : [];
  const placeById = new Map(existingPlaces.map((row) => [row.id, row]));

  const mountainPlaceById = new Map(seed.mountainPlaces.map((place) => [place.id, place]));

  for (const entry of seed.mountainEntries) {
    const existing = entryById.get(entry.id);
    const place = mountainPlaceById.get(entry.placeId ?? entry.id);
    const dbPlace = place ? placeById.get(place.id) : undefined;
    const dbFingerprint = existing
      ? gitRepoFingerprint(
          entryFingerprintPayload(
            {
              ...entry,
              placeId: existing.placeId,
              slug: existing.slug,
              name: existing.name,
              href: existing.href,
              mapHref: existing.mapHref,
              sourceId: existing.sourceId,
              tags: existing.tags ?? [],
              meta: (existing.meta as Record<string, unknown>) ?? {},
              searchText: existing.searchText,
            },
            dbPlace
              ? {
                  id: dbPlace.id,
                  name: dbPlace.name,
                  lat: dbPlace.lat,
                  lng: dbPlace.lng,
                  elevationFt: dbPlace.elevationFt,
                  state: dbPlace.state,
                  region: dbPlace.region,
                  terrain: dbPlace.terrain,
                }
              : null,
          ),
        )
      : null;
    const decision = decideGitSync({
      gitFingerprint: entry.fingerprint,
      storedFingerprint: existing?.repoFingerprint,
      rowExists: Boolean(existing),
      dbFingerprint,
    });
    bump(mountainCounts, decision);
    if (decision === 'skip') continue;
    if (decision === 'backfill') {
      await db.update(catalogEntries).set({ repoFingerprint: entry.fingerprint }).where(eq(catalogEntries.id, entry.id));
      continue;
    }
    if (place) await upsertPlace(place, now);
    await upsertEntry(entry, entry.fingerprint, now);
  }

  for (const entry of seed.peakEntries) {
    const existing = entryById.get(entry.id);
    const dbPlace = entry.placeId ? placeById.get(entry.placeId) : undefined;
    const dbFingerprint = existing
      ? gitRepoFingerprint(
          entryFingerprintPayload(
            {
              ...entry,
              placeId: existing.placeId,
              slug: existing.slug,
              name: existing.name,
              href: existing.href,
              mapHref: existing.mapHref,
              sourceId: existing.sourceId,
              tags: existing.tags ?? [],
              meta: (existing.meta as Record<string, unknown>) ?? {},
              searchText: existing.searchText,
            },
            dbPlace
              ? {
                  id: dbPlace.id,
                  name: dbPlace.name,
                  lat: dbPlace.lat,
                  lng: dbPlace.lng,
                  elevationFt: dbPlace.elevationFt,
                  state: dbPlace.state,
                  region: dbPlace.region,
                  terrain: dbPlace.terrain,
                }
              : null,
          ),
        )
      : null;
    const decision = decideGitSync({
      gitFingerprint: entry.fingerprint,
      storedFingerprint: existing?.repoFingerprint,
      rowExists: Boolean(existing),
      dbFingerprint,
    });
    bump(peakCounts, decision);
    if (decision === 'skip') continue;
    if (decision === 'backfill') {
      await db.update(catalogEntries).set({ repoFingerprint: entry.fingerprint }).where(eq(catalogEntries.id, entry.id));
      continue;
    }
    if (entry.placeId && !mountainPlaceById.has(entry.placeId)) {
      await upsertPlace(
        {
          id: entry.placeId,
          name: entry.name,
          lat: entry.lat,
          lng: entry.lng,
          elevationFt: entry.elevationFt,
          state: entry.state,
          region: entry.region,
          terrain: 'land',
        },
        now,
      );
    }
    await upsertEntry(entry, entry.fingerprint, now);
  }

  const addedIds = [...seed.riverEntries, ...seed.stationEntries].map((entry) => entry.id);
  const storedAdded = await db
    .select({
      id: catalogEntries.id,
      placeId: catalogEntries.placeId,
      slug: catalogEntries.slug,
      name: catalogEntries.name,
      href: catalogEntries.href,
      mapHref: catalogEntries.mapHref,
      sourceId: catalogEntries.sourceId,
      tags: catalogEntries.tags,
      meta: catalogEntries.meta,
      searchText: catalogEntries.searchText,
      repoFingerprint: catalogEntries.repoFingerprint,
    })
    .from(catalogEntries)
    .where(inArray(catalogEntries.id, addedIds));
  const storedAddedById = new Map(storedAdded.map((row) => [row.id, row]));
  const stationIds = new Set(seed.stationEntries.map((entry) => entry.id));

  for (const { place, fingerprint, ...entry } of [...seed.riverEntries, ...seed.stationEntries]) {
    const existing = storedAddedById.get(entry.id);
    const decision =
      existing && stationIds.has(entry.id)
        ? 'skip'
        : decideGitSync({
            gitFingerprint: fingerprint,
            storedFingerprint: existing?.repoFingerprint,
            rowExists: Boolean(existing),
            dbFingerprint: existing
              ? gitRepoFingerprint(
                  entryFingerprintPayload(
                    { ...entry, ...existing, tags: existing.tags ?? [], meta: existing.meta ?? {} },
                    null,
                  ),
                )
              : null,
          });
    bump(waterCounts, decision);
    if (decision === 'skip') continue;
    if (decision === 'backfill') {
      await db.update(catalogEntries).set({ repoFingerprint: fingerprint }).where(eq(catalogEntries.id, entry.id));
      continue;
    }
    if (place) await db.insert(catalogPlaces).values({ ...place, updatedAt: now }).onConflictDoNothing();
    await upsertEntry(entry, fingerprint, now);
  }

  const existingMountainPeaks = await db
    .select({
      mountainPlaceId: catalogMountainPeaks.mountainPlaceId,
      peakSlug: catalogMountainPeaks.peakSlug,
      listId: catalogMountainPeaks.listId,
      listShort: catalogMountainPeaks.listShort,
      listName: catalogMountainPeaks.listName,
      repoFingerprint: catalogMountainPeaks.repoFingerprint,
    })
    .from(catalogMountainPeaks);
  const mountainPeakByKey = new Map(
    existingMountainPeaks.map((row) => [`${row.mountainPlaceId}:${row.peakSlug}`, row]),
  );

  for (const row of seed.mountainPeaks) {
    const key = `${row.mountainPlaceId}:${row.peakSlug}`;
    const existing = mountainPeakByKey.get(key);
    const decision = decideGitSync({
      gitFingerprint: row.fingerprint,
      storedFingerprint: existing?.repoFingerprint,
      rowExists: Boolean(existing),
      dbFingerprint: existing ? gitRepoFingerprint(mountainPeakFingerprintPayload(existing)) : null,
    });
    bump(mountainPeakCounts, decision);
    if (decision === 'skip') continue;
    if (decision === 'backfill') {
      await db
        .update(catalogMountainPeaks)
        .set({ repoFingerprint: row.fingerprint })
        .where(
          and(
            eq(catalogMountainPeaks.mountainPlaceId, row.mountainPlaceId),
            eq(catalogMountainPeaks.peakSlug, row.peakSlug),
          ),
        );
      continue;
    }
    await db
      .insert(catalogMountainPeaks)
      .values({
        mountainPlaceId: row.mountainPlaceId,
        peakSlug: row.peakSlug,
        listId: row.listId,
        listShort: row.listShort,
        listName: row.listName,
        repoFingerprint: row.fingerprint,
      })
      .onConflictDoUpdate({
        target: [catalogMountainPeaks.mountainPlaceId, catalogMountainPeaks.peakSlug],
        set: {
          listId: row.listId,
          listShort: row.listShort,
          listName: row.listName,
          repoFingerprint: row.fingerprint,
        },
      });
  }

  const poiIds = seed.poi.map((row) => row.placeId);
  const existingPoi =
    poiIds.length > 0
      ? await db
          .select({
            placeId: catalogPoi.placeId,
            kind: catalogPoi.kind,
            sectionId: catalogPoi.sectionId,
            sectionTitle: catalogPoi.sectionTitle,
            href: catalogPoi.href,
            state: catalogPoi.state,
            stateName: catalogPoi.stateName,
            lists: catalogPoi.lists,
            peakHref: catalogPoi.peakHref,
            hasForecast: catalogPoi.hasForecast,
            isBase: catalogPoi.isBase,
            displayName: catalogPoi.displayName,
            repoFingerprint: catalogPoi.repoFingerprint,
          })
          .from(catalogPoi)
          .where(inArray(catalogPoi.placeId, poiIds))
      : [];
  const poiById = new Map(existingPoi.map((row) => [row.placeId, row]));

  // Refresh place map after mountain upserts.
  const latestPlaces =
    placeIds.length > 0
      ? await db
          .select({
            id: catalogPlaces.id,
            name: catalogPlaces.name,
            lat: catalogPlaces.lat,
            lng: catalogPlaces.lng,
            elevationFt: catalogPlaces.elevationFt,
            state: catalogPlaces.state,
            region: catalogPlaces.region,
            terrain: catalogPlaces.terrain,
          })
          .from(catalogPlaces)
          .where(inArray(catalogPlaces.id, placeIds))
      : [];
  const latestPlaceById = new Map(latestPlaces.map((row) => [row.id, row]));

  for (const row of seed.poi) {
    const existing = poiById.get(row.placeId);
    const dbPlace = latestPlaceById.get(row.placeId);
    const dbFingerprint =
      existing && dbPlace
        ? gitRepoFingerprint(
            poiFingerprintPayload(
              {
                placeId: existing.placeId,
                kind: existing.kind as CatalogSeedPoi['kind'],
                sectionId: existing.sectionId,
                sectionTitle: existing.sectionTitle,
                href: existing.href,
                state: existing.state,
                stateName: existing.stateName,
                lists: existing.lists ?? [],
                peakHref: existing.peakHref,
                hasForecast: existing.hasForecast,
                isBase: existing.isBase,
                displayName: existing.displayName,
              },
              {
                id: dbPlace.id,
                name: dbPlace.name,
                lat: dbPlace.lat,
                lng: dbPlace.lng,
                elevationFt: dbPlace.elevationFt,
                state: dbPlace.state,
                region: dbPlace.region,
                terrain: dbPlace.terrain,
              },
            ),
          )
        : null;
    const decision = decideGitSync({
      gitFingerprint: row.fingerprint,
      storedFingerprint: existing?.repoFingerprint,
      rowExists: Boolean(existing),
      dbFingerprint,
    });
    bump(poiCounts, decision);
    if (decision === 'skip') continue;
    if (decision === 'backfill') {
      await db.update(catalogPoi).set({ repoFingerprint: row.fingerprint }).where(eq(catalogPoi.placeId, row.placeId));
      continue;
    }
    await upsertPlace(row.place, now);
    await upsertPoi(
      {
        placeId: row.placeId,
        kind: row.kind,
        sectionId: row.sectionId,
        sectionTitle: row.sectionTitle,
        href: row.href,
        state: row.state,
        stateName: row.stateName,
        lists: row.lists,
        peakHref: row.peakHref,
        hasForecast: row.hasForecast,
        isBase: row.isBase,
        displayName: row.displayName,
      },
      row.fingerprint,
    );
  }

  const retired = retiredCatalogRows();
  const removed = {
    poi: await db.delete(catalogPoi).where(inArray(catalogPoi.placeId, retired.poiIds)).returning({ id: catalogPoi.placeId }),
    entries: await db
      .delete(catalogEntries)
      .where(inArray(catalogEntries.id, retired.entryIds))
      .returning({ id: catalogEntries.id }),
    peaks: await db
      .delete(catalogMountainPeaks)
      .where(inArray(catalogMountainPeaks.mountainPlaceId, retired.mountainIds))
      .returning({ id: catalogMountainPeaks.peakSlug }),
    pairs: await db
      .delete(catalogPeakPairs)
      .where(inArray(catalogPeakPairs.placeId, retired.mountainIds))
      .returning({ id: catalogPeakPairs.peakSlug }),
  };

  const dbOnlyPoi = await db.select({ placeId: catalogPoi.placeId }).from(catalogPoi);
  const gitPoi = new Set(poiIds);
  const poiOnly = dbOnlyPoi.filter((row) => !gitPoi.has(row.placeId)).length;

  console.log(
    `catalog:sync-git-catalog blobs upserted ${blobCounts.upserted} inserted ${blobCounts.inserted} fingerprint-only ${blobCounts.backfilled} skipped ${blobCounts.skipped}; ` +
      `mountains upserted ${mountainCounts.upserted} inserted ${mountainCounts.inserted} fingerprint-only ${mountainCounts.backfilled} skipped ${mountainCounts.skipped}; ` +
      `peaks upserted ${peakCounts.upserted} inserted ${peakCounts.inserted} fingerprint-only ${peakCounts.backfilled} skipped ${peakCounts.skipped}; ` +
      `mountain peaks upserted ${mountainPeakCounts.upserted} inserted ${mountainPeakCounts.inserted} fingerprint-only ${mountainPeakCounts.backfilled} skipped ${mountainPeakCounts.skipped}; ` +
      `poi upserted ${poiCounts.upserted} inserted ${poiCounts.inserted} fingerprint-only ${poiCounts.backfilled} skipped ${poiCounts.skipped}; ` +
      `rivers and stations upserted ${waterCounts.upserted} inserted ${waterCounts.inserted} fingerprint-only ${waterCounts.backfilled} skipped ${waterCounts.skipped}; ` +
      `retired rows removed: poi ${removed.poi.length} entries ${removed.entries.length} mountain peaks ${removed.peaks.length} peak pairs ${removed.pairs.length}; ` +
      `${poiOnly} POI row(s) in DB only (left unchanged)`,
  );
  await closeDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
