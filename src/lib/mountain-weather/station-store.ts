import { inArray, sql } from 'drizzle-orm';
import { unstable_cache } from 'next/cache';
import { getDb, isDatabaseConfigured } from '@/db';
import { stationLatestReadings } from '@/db/schema';
import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';
import {
  fillFromStore,
  newSaveMemory,
  readingsToStore,
  rememberSaved,
  rowsDueForSave,
  type StoredReading,
  type StoredReadingRow,
} from '@/lib/mountain-weather/station-store-merge';

/**
 * The database side of the last-good-reading store. Every call is optional: with no DATABASE_URL, a slow database or
 * any error, reads return nothing and writes do nothing, so weather pages behave exactly as they do without a store.
 */

/** A database call that takes longer than this is given up on; the page goes on without saved readings. */
const STORE_TIMEOUT_MS = 2_500;

async function withTimeout<T>(work: Promise<T>, fallback: T, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<T>((resolve) => {
    timer = setTimeout(() => {
      console.warn(`station store ${label}: gave up after ${STORE_TIMEOUT_MS} ms`);
      resolve(fallback);
    }, STORE_TIMEOUT_MS);
  });
  try {
    return await Promise.race([
      work.catch((error: unknown) => {
        console.error(`station store ${label} failed`, error instanceof Error ? error.message : error);
        return fallback;
      }),
      timeout,
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Saved readings are only a fallback for stations that did not report, and each is good for hours (the shortest drop
 * cutoff is 6). A station that is not reporting is not being saved either, so its row does not change, and a station
 * that newly stops reporting changes the id list and so the cache key. One read per id list is shared for 6 hours.
 * The live report refreshes every 5 minutes; without this each refresh queried Neon, whose free plan suspends it only
 * after 5 idle minutes, so it never got to sleep.
 */
const STORED_READ_SECONDS = 6 * 60 * 60;

/** Throws on failure or timeout, so a failed read is never cached (unstable_cache does not store thrown errors). */
const readStoredFromDbCached = unstable_cache(
  async (stationIds: string[]): Promise<StoredReadingRow[]> => {
    const rows = await withTimeout<StoredReadingRow[] | null>(readStoredFromDb(stationIds), null, 'read');
    if (rows === null) throw new Error('station store read failed');
    return rows;
  },
  ['station-store-read-v1'],
  { revalidate: STORED_READ_SECONDS },
);

/** Saved rows for these station ids (any source). Empty when there is no database or it fails. */
export async function readStoredStationReadings(stationIds: string[]): Promise<StoredReadingRow[]> {
  if (!isDatabaseConfigured() || stationIds.length === 0) return [];
  try {
    return await readStoredFromDbCached([...new Set(stationIds)].sort());
  } catch {
    return [];
  }
}

async function readStoredFromDb(stationIds: string[]): Promise<StoredReadingRow[]> {
  const rows = await getDb()
    .select({
      source: stationLatestReadings.source,
      stationId: stationLatestReadings.stationId,
      reading: stationLatestReadings.reading,
      observedAt: stationLatestReadings.observedAt,
    })
    .from(stationLatestReadings)
    .where(inArray(stationLatestReadings.stationId, [...new Set(stationIds)]));
  return rows.map((row) => ({
    source: row.source,
    stationId: row.stationId,
    reading: row.reading as unknown as StoredReading,
    observedAt: row.observedAt.toISOString(),
  }));
}

/** One station's last saved reading within the cap, for its station page when the source did not answer. */
export async function readStoredStation(stationId: string): Promise<MeasuredStation | null> {
  const rows = await readStoredStationReadings([stationId]);
  return fillFromStore([{ stationId, name: stationId, reason: 'station not reporting' }], rows, new Set())[0] ?? null;
}

/** This server instance's write throttle (see rowsDueForSave). A new instance writes once, then waits like the rest. */
const saveMemory = newSaveMemory();

/**
 * Saves fresh, dated, live readings from a load, at most once per 30 minutes per source and only stations whose
 * reading changed, in one statement. A row is only overwritten when the new reading's own time is newer than the saved
 * one, so a source that resends an old reading never moves a station backwards.
 */
export async function saveStationReadings(stations: MeasuredStation[]): Promise<number> {
  if (!isDatabaseConfigured()) return 0;
  const rows = rowsDueForSave(readingsToStore(stations), saveMemory);
  if (rows.length === 0) return 0;
  const now = new Date();
  const work = (async () => {
    await getDb()
      .insert(stationLatestReadings)
      .values(
        rows.map((row) => ({
          source: row.source,
          stationId: row.stationId,
          reading: row.reading as unknown as Record<string, unknown>,
          observedAt: new Date(row.observedAt),
          savedAt: now,
        })),
      )
      .onConflictDoUpdate({
        target: [stationLatestReadings.source, stationLatestReadings.stationId],
        set: {
          reading: sql`excluded.reading`,
          observedAt: sql`excluded.observed_at`,
          savedAt: sql`excluded.saved_at`,
        },
        setWhere: sql`${stationLatestReadings.observedAt} < excluded.observed_at`,
      });
    rememberSaved(rows, saveMemory);
    return rows.length;
  })();
  return withTimeout(work, 0, 'save');
}
