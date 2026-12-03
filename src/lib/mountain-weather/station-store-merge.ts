import type { MeasuredStation } from '@/lib/mountain-weather/measured-conditions';

/**
 * Pure rules for the last-good-reading store (no database here; the DB side is station-store.ts).
 * A saved reading is only ever the station's own reading with its own time and source. It is never live: it is always
 * marked stale and `fromStore`, so it never counts in the headline numbers or the home panel.
 */

/** A saved reading older than this (by the station's own time) is not shown at all. */
export const STORED_READING_MAX_AGE_MINUTES = 12 * 60;

/** Why a station is shown from the store. */
export type StoredReason = 'source did not answer' | 'station not reporting';

/** The fields saved for a station: the reading as it came in, without anything worked out at load time (age, stale). */
export type StoredReading = Omit<MeasuredStation, 'ageMinutes' | 'stale' | 'undated' | 'observer' | 'fromStore' | 'fromStoreReason'> & {
  observedAt: string;
};

/** One row of `station_latest_readings`. */
export type StoredReadingRow = {
  source: string;
  stationId: string;
  reading: StoredReading;
  observedAt: string;
};

/** A station the live load could not show, and why. */
export type StoreCandidate = { stationId: string; name: string; reason: StoredReason };

/** Which readings from a load are worth saving: fresh, dated, live readings only (never observers or saved ones). */
export function readingsToStore(stations: MeasuredStation[]): StoredReadingRow[] {
  const rows: StoredReadingRow[] = [];
  for (const s of stations) {
    if (s.fromStore || s.stale || s.undated || s.observer || !s.observedAt) continue;
    if (Number.isNaN(Date.parse(s.observedAt))) continue;
    const reading: StoredReading = {
      source: s.source,
      sourceUrl: s.sourceUrl,
      stationId: s.stationId,
      name: s.name,
      tag: s.tag,
      state: s.state,
      elevationFt: s.elevationFt,
      observedAt: s.observedAt,
      columns: s.columns,
      snowDepthIn: s.snowDepthIn,
      road: s.road,
      temperature: s.temperature,
      windChill: s.windChill,
      windSpeed: s.windSpeed,
      windGust: s.windGust,
    };
    rows.push({ source: s.source, stationId: s.stationId, reading, observedAt: s.observedAt });
  }
  return rows;
}

/** True when `next` should replace `current`: only a strictly newer station time overwrites. */
export function isNewerReading(current: string | null | undefined, next: string): boolean {
  const n = Date.parse(next);
  if (Number.isNaN(n)) return false;
  if (!current) return true;
  const c = Date.parse(current);
  return Number.isNaN(c) || n > c;
}

/** Minutes between the station's own time and now; null when the time cannot be read or is in the future. */
function ageFrom(observedAt: string, nowMs: number): number | null {
  const t = Date.parse(observedAt);
  if (Number.isNaN(t)) return null;
  const age = Math.round((nowMs - t) / 60_000);
  return age < 0 ? null : age;
}

/** A saved row turned back into a station row: its real age, always stale, always marked as saved. */
export function storedToMeasured(row: StoredReadingRow, reason: StoredReason, nowMs = Date.now(), maxAgeMinutes = STORED_READING_MAX_AGE_MINUTES): MeasuredStation | null {
  const age = ageFrom(row.observedAt, nowMs);
  if (age === null || age > maxAgeMinutes) return null;
  const r = row.reading;
  return {
    source: r.source,
    sourceUrl: r.sourceUrl,
    stationId: r.stationId,
    name: r.name,
    tag: r.tag,
    state: r.state,
    elevationFt: r.elevationFt ?? null,
    observedAt: row.observedAt,
    ageMinutes: age,
    columns: r.columns,
    snowDepthIn: r.snowDepthIn ?? null,
    road: r.road,
    temperature: r.temperature ?? null,
    windChill: r.windChill ?? null,
    windSpeed: r.windSpeed ?? null,
    windGust: r.windGust ?? null,
    stale: true,
    fromStore: true,
    fromStoreReason: reason,
  };
}

/**
 * Fills stations the live load could not show from their saved rows. Only candidates (stations not already shown)
 * are filled, each at most once, from its newest saved row within the cap.
 */
export function fillFromStore(
  candidates: StoreCandidate[],
  rows: StoredReadingRow[],
  shownIds: ReadonlySet<string>,
  nowMs = Date.now(),
  maxAgeMinutes = STORED_READING_MAX_AGE_MINUTES,
): MeasuredStation[] {
  const newest = new Map<string, StoredReadingRow>();
  for (const row of rows) {
    const prior = newest.get(row.stationId);
    if (!prior || isNewerReading(prior.observedAt, row.observedAt)) newest.set(row.stationId, row);
  }
  const out: MeasuredStation[] = [];
  const done = new Set<string>();
  for (const candidate of candidates) {
    if (shownIds.has(candidate.stationId) || done.has(candidate.stationId)) continue;
    const row = newest.get(candidate.stationId);
    if (!row) continue;
    const station = storedToMeasured(row, candidate.reason, nowMs, maxAgeMinutes);
    if (!station) continue;
    done.add(candidate.stationId);
    out.push(station);
  }
  return out;
}

/** The line shown beside a saved reading: "Last saved reading · 3 h 5 min ago · source did not answer". */
export function storedReadingLine(ageText: string, reason: StoredReason | undefined): string {
  return ['Last saved reading', `${ageText} ago`, reason ?? 'not live'].join(' · ');
}

/** Each source is saved at most this often (Neon free-plan compute budget). The cached load refreshes every 5 min. */
export const SAVE_EVERY_MINUTES_PER_SOURCE = 30;

/** What this server instance last saved: when each source was written, and the station time written for each station. */
export type SaveMemory = {
  sourceSavedAtMs: Map<string, number>;
  /** Key `${source}|${stationId}` → the observedAt last written. */
  stationObservedAt: Map<string, string>;
};

export function newSaveMemory(): SaveMemory {
  return { sourceSavedAtMs: new Map(), stationObservedAt: new Map() };
}

/**
 * The rows worth writing now: only for sources not written in the last 30 minutes, and only stations whose reading is
 * newer than what was last written. Returns nothing when nothing changed, so a quiet refresh makes no database call.
 */
export function rowsDueForSave(
  rows: StoredReadingRow[],
  memory: SaveMemory,
  nowMs = Date.now(),
  everyMinutes = SAVE_EVERY_MINUTES_PER_SOURCE,
): StoredReadingRow[] {
  return rows.filter((row) => {
    const last = memory.sourceSavedAtMs.get(row.source);
    if (last !== undefined && nowMs - last < everyMinutes * 60_000) return false;
    return isNewerReading(memory.stationObservedAt.get(`${row.source}|${row.stationId}`), row.observedAt);
  });
}

/** Records a successful write, so the same source waits 30 minutes and unchanged stations are not written again. */
export function rememberSaved(rows: StoredReadingRow[], memory: SaveMemory, nowMs = Date.now()): void {
  for (const row of rows) {
    memory.sourceSavedAtMs.set(row.source, nowMs);
    memory.stationObservedAt.set(`${row.source}|${row.stationId}`, row.observedAt);
  }
}
