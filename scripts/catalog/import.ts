process.env.CATALOG_IMPORT = '1';

/**
 * One-time import: copies the legacy file-based catalog into Postgres.
 * Refuses to run when catalog_entries already has rows (so file edits cannot clobber DB edits).
 * Use ALLOW_CATALOG_REIMPORT=1 only on a throwaway database.
 *
 * `--offline` (CI) uses only data in the repo: no freshwater rows and no saltwater rows from state GIS servers.
 * It is refused on any database that is not on this machine, because a real catalog needs those rows.
 */
import 'dotenv/config';
import { sql } from 'drizzle-orm';
import {
  catalogBlobs,
  catalogEntries,
  catalogMountainPeaks,
  catalogPeakPairs,
  catalogPlaces,
  catalogPoi,
  catalogStationFeeds,
  catalogStationLocations,
  catalogWebcams,
} from '@/db/schema';
import {
  buildPeakPairRows,
  buildStationFeedRows,
  buildStationLocationRows,
} from '@/lib/catalog/normalized-catalog-seed';
import { webcamRowFromDef } from '@/lib/catalog/load-webcams';
import { webcamsFromFiles } from '@/lib/mountain-weather/webcams-from-files';
import { buildCatalogBlobSeeds } from '@/lib/catalog/import/file-blobs';
import {
  GIT_SYNC_BLOB_KEYS,
  entryFingerprintPayload,
  mountainPeakFingerprintPayload,
  poiFingerprintPayload,
} from '@/lib/catalog/git-catalog-sync-seed';
import { gitRepoFingerprint } from '@/lib/catalog/git-repo-fingerprint';
import { buildSaltwaterCatalogSeed } from '@/lib/catalog/import/saltwater-seed';
import { getDb, closeDb, isDatabaseConfigured } from '@/db';
import { buildCatalogSeed } from '@/lib/catalog/build-seed';
import { loadFreshwaterCatalogRowsForImport } from './freshwater-import';
import { mapOpenHref } from '@/lib/maps/map-hub-search';
import type { CatalogSeedEntry, CatalogSeedPlace } from '@/lib/catalog/seed-types';
import type { FreshwaterRow } from '@/lib/fishing/freshwater-rows';

function catalogHref(row: FreshwaterRow): string {
  if (row.href?.startsWith('/')) return row.href;
  const params = new URLSearchParams();
  if (row.stateCode) params.set('state', row.stateCode);
  params.set('q', row.name);
  return `/fishing/freshwater?${params.toString()}`;
}

function freshwaterToSeed(row: FreshwaterRow): { place: CatalogSeedPlace; entry: CatalogSeedEntry } {
  const lat = row.lat;
  const lng = row.lon;
  const placeId = `freshwater:${row.id}`;
  return {
    place: {
      id: placeId,
      name: row.name,
      lat: typeof lat === 'number' && Number.isFinite(lat) ? lat : null,
      lng: typeof lng === 'number' && Number.isFinite(lng) ? lng : null,
      elevationFt: null,
      state: row.stateCode ?? null,
      region: `${row.stateLabel} · ${row.kind}`,
      terrain: 'water',
    },
    entry: {
      id: `freshwater:${row.id}`,
      placeId,
      slug: row.site ?? null,
      kind: 'freshwater_spot',
      name: row.name,
      region: `${row.stateLabel} · ${row.kind}`,
      state: row.stateCode ?? null,
      lat: typeof lat === 'number' && Number.isFinite(lat) ? lat : null,
      lng: typeof lng === 'number' && Number.isFinite(lng) ? lng : null,
      elevationFt: null,
      tags: [row.kind],
      href: catalogHref(row),
      mapHref:
        typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng)
          ? mapOpenHref('fishing', lat, lng, `freshwater:${row.id}`)
          : null,
      sourceId: row.site,
      where: 'water',
      meta: { freshwaterKind: row.kind },
      searchText: row.search,
    },
  };
}

/** Same URL order as getDb(): the unpooled URL wins. */
function isLocalDatabase(): boolean {
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  return Boolean(url) && ['localhost', '127.0.0.1'].includes(new URL(url!).hostname);
}

async function main() {
  if (!isDatabaseConfigured()) {
    console.error('DATABASE_URL or DATABASE_URL_UNPOOLED is not set.');
    process.exit(1);
  }

  const offline = process.argv.includes('--offline');
  if (offline && !isLocalDatabase()) {
    console.error('--offline leaves out the live fishing rows, so it only runs on a localhost database.');
    process.exit(1);
  }

  const db = getDb();
  const countRow = await db.select({ n: sql<number>`count(*)::int` }).from(catalogEntries);
  const existing = countRow[0]?.n ?? 0;
  if (existing > 0 && process.env.ALLOW_CATALOG_REIMPORT !== '1') {
    console.error(
      `catalog_entries already has ${existing} rows. Import is one-time only; edit the database directly, or set ALLOW_CATALOG_REIMPORT=1 on a disposable database.`,
    );
    process.exit(1);
  }

  if (existing > 0) {
    await db.delete(catalogMountainPeaks);
    await db.delete(catalogPoi);
    await db.delete(catalogWebcams);
    await db.delete(catalogStationLocations);
    await db.delete(catalogStationFeeds);
    await db.delete(catalogPeakPairs);
    await db.delete(catalogEntries);
    await db.delete(catalogPlaces);
    await db.delete(catalogBlobs);
  }

  const bundle = buildCatalogSeed();
  const blobSeeds = buildCatalogBlobSeeds();
  const saltwaterSeed = await buildSaltwaterCatalogSeed(offline ? [] : undefined);
  const freshwaterRows = offline ? [] : await loadFreshwaterCatalogRowsForImport();
  const seenFresh = new Set<string>();
  for (const row of freshwaterRows) {
    const key = `${row.stateCode ?? 'all'}:${row.kind}:${row.name}`;
    if (seenFresh.has(key)) continue;
    seenFresh.add(key);
    const { place, entry } = freshwaterToSeed(row);
    bundle.places.push(place);
    bundle.entries.push(entry);
  }

  const entryIds = new Set(bundle.entries.map((entry) => entry.id));
  for (const place of saltwaterSeed.places) {
    if (!bundle.places.some((row) => row.id === place.id)) bundle.places.push(place);
  }
  for (const entry of saltwaterSeed.entries) {
    if (entryIds.has(entry.id)) continue;
    entryIds.add(entry.id);
    bundle.entries.push(entry);
  }

  const now = new Date();
  const chunkInsert = async <T>(label: string, rows: T[], work: (slice: T[]) => Promise<unknown>) => {
    const size = 250;
    for (let i = 0; i < rows.length; i += size) {
      const slice = rows.slice(i, i + size);
      await work(slice);
    }
    console.log(`catalog:import ${label}: ${rows.length}`);
  };

  const webcamRows = webcamsFromFiles().map((cam) => webcamRowFromDef(cam, now));
  if (webcamRows.length > 0) {
    await chunkInsert('webcams', webcamRows, (slice) => db.insert(catalogWebcams).values(slice));
  }

  const pairRows = buildPeakPairRows();
  if (pairRows.length > 0) {
    await chunkInsert('peakPairs', pairRows, (slice) => db.insert(catalogPeakPairs).values(slice));
  }
  const feedRows = buildStationFeedRows(now);
  if (feedRows.length > 0) {
    await chunkInsert('stationFeeds', feedRows, (slice) => db.insert(catalogStationFeeds).values(slice));
  }
  const locRows = buildStationLocationRows();
  if (locRows.length > 0) {
    await chunkInsert('stationLocations', locRows, (slice) => db.insert(catalogStationLocations).values(slice));
  }

  if (blobSeeds.length > 0) {
    const gitSyncBlobKeys = new Set<string>(GIT_SYNC_BLOB_KEYS);
    await db.insert(catalogBlobs).values(
      blobSeeds.map((blob) => ({
        key: blob.key,
        data: blob.data as Record<string, unknown>,
        repoFingerprint: gitSyncBlobKeys.has(blob.key) ? gitRepoFingerprint(blob.data) : null,
        updatedAt: now,
      })),
    );
  }
  await chunkInsert('places', bundle.places, (slice) =>
    db.insert(catalogPlaces).values(slice.map((place) => ({ ...place, updatedAt: now }))),
  );
  const placeByIdForEntries = new Map(bundle.places.map((place) => [place.id, place]));
  await chunkInsert('entries', bundle.entries, (slice) =>
    db.insert(catalogEntries).values(
      slice.map((entry) => {
        const { placeId, ...rest } = entry;
        const repoFingerprint =
          entry.kind === 'mountain' || entry.kind === 'peak'
            ? gitRepoFingerprint(
                entryFingerprintPayload(entry, entry.placeId ? placeByIdForEntries.get(entry.placeId) ?? null : null),
              )
            : null;
        return { ...rest, placeId, repoFingerprint, updatedAt: now };
      }),
    ),
  );
  if (bundle.poi.length > 0) {
    const placeById = new Map(bundle.places.map((place) => [place.id, place]));
    await db.insert(catalogPoi).values(
      bundle.poi.map((row) => {
        const place = placeById.get(row.placeId);
        return {
          ...row,
          repoFingerprint: place ? gitRepoFingerprint(poiFingerprintPayload(row, place)) : null,
        };
      }),
    );
    console.log(`catalog:import poi: ${bundle.poi.length}`);
  }
  if (bundle.mountainPeaks.length > 0) {
    await chunkInsert('mountainPeaks', bundle.mountainPeaks, (slice) =>
      db.insert(catalogMountainPeaks).values(
        slice.map((row) => ({
          ...row,
          repoFingerprint: gitRepoFingerprint(mountainPeakFingerprintPayload(row)),
        })),
      ),
    );
  }

  console.log(
    `catalog:import wrote ${bundle.places.length} places, ${bundle.entries.length} entries, ${bundle.poi.length} poi, ${bundle.mountainPeaks.length} mountain peaks`,
  );
  await closeDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});