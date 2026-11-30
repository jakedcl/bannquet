#!/usr/bin/env tsx
/**
 * One-time import of tracks from a Strava account export (Settings → My Account →
 * Download or Delete Your Account → Request Your Archive) into one member's profile.
 *
 * Dry run:  npx tsx scripts/import-strava-export.ts ~/Downloads/export_123 --handle jake
 * Import:   npx tsx scripts/import-strava-export.ts ~/Downloads/export_123 --handle jake --write
 * Options:  --northeast-only   skip tracks that start outside the Northeast box
 *
 * Tracks only. Photos in the export have no location or time, so they can't be pinned.
 * Reads .gpx, .gpx.gz and .fit. Rock Climbs import as hikes; types with no match (Swim...) are skipped.
 * Runs, walks and rides are saved with their ends hidden; hikes and ski days are not.
 * Re-running is safe: rows are keyed on the Strava activity ID, and an activity whose
 * start time matches a route the member already uploaded is left alone.
 *
 * Needs DATABASE_URL for the handle lookup and duplicate check (preview branch first).
 * Without it, the dry run only reads the export.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { sql } from 'drizzle-orm';
import { closeDb, getDb, isDatabaseConfigured } from '@/db';
import type { Activity } from '@/lib/activities';
import { parseFit } from '@/lib/fit';
import { lineWkt, parseGpx, trackStats, type TrackPoint } from '@/lib/gpx';
import { cleanRouteNotes, cleanRouteTitle, routeTitle } from '@/lib/route-title';
import {
  STRAVA_EXPORT_SOURCE,
  hideEndsFor,
  isNortheast,
  mapStravaType,
  readActivitiesCsv,
  type StravaActivityRow,
} from '@/lib/strava-export';

/** An uploaded route starting within this many seconds of a Strava activity is the same outing. */
const SAME_START_S = 120;

type Planned = {
  row: StravaActivityRow;
  activity: Activity;
  wkt: string;
  startedAt: string | null;
  endedAt: string | null;
  distanceM: number;
  elevGainM: number;
  hideEnds: boolean;
};

type Skip = { id: string; name: string; reason: string };

function args() {
  const argv = process.argv.slice(2);
  const valueOf = (flag: string) => {
    const at = argv.indexOf(flag);
    return at >= 0 ? argv[at + 1] : undefined;
  };
  const dir = argv.find((arg, index) => !arg.startsWith('--') && argv[index - 1] !== '--handle');
  return {
    dir: dir ? resolve(dir.replace(/^~(?=\/)/, process.env.HOME ?? '~')) : undefined,
    handle: valueOf('--handle')?.replace(/^@/, '').toLowerCase(),
    write: argv.includes('--write'),
    northeastOnly: argv.includes('--northeast-only'),
  };
}

function readFile(path: string): Buffer {
  const bytes = readFileSync(path);
  return path.endsWith('.gz') ? gunzipSync(bytes) : bytes;
}

function plan(dir: string, northeastOnly: boolean): { planned: Planned[]; skipped: Skip[] } {
  const rows = readActivitiesCsv(readFileSync(join(dir, 'activities.csv'), 'utf8'));
  const planned: Planned[] = [];
  const skipped: Skip[] = [];
  for (const row of rows) {
    const skip = (reason: string) => skipped.push({ id: row.id, name: row.name, reason });
    const activity = mapStravaType(row.type);
    if (!activity) {
      skip(`type "${row.type}"`);
      continue;
    }
    if (!row.filename) {
      skip('no GPS file');
      continue;
    }
    const isFit = /\.fit(\.gz)?$/i.test(row.filename);
    if (!isFit && !/\.gpx(\.gz)?$/i.test(row.filename)) {
      skip(`unsupported file ${row.filename}`);
      continue;
    }
    const path = join(dir, row.filename);
    if (!existsSync(path)) {
      skip(`missing ${row.filename}`);
      continue;
    }
    let parsed: { points: TrackPoint[]; startedAt: string | null; endedAt: string | null };
    try {
      parsed = isFit ? parseFit(readFile(path)) : parseGpx(readFile(path).toString('utf8'));
    } catch (error) {
      skip(`could not read ${row.filename}: ${error instanceof Error ? error.message : error}`);
      continue;
    }
    const wkt = lineWkt(parsed.points);
    const start = parsed.points[0];
    if (!wkt || !start) {
      skip('no route in GPX');
      continue;
    }
    if (northeastOnly && !isNortheast(start.lat, start.lng)) {
      skip(`outside Northeast (${start.lat.toFixed(2)}, ${start.lng.toFixed(2)})`);
      continue;
    }
    const measured = trackStats(parsed.points);
    planned.push({
      row,
      activity,
      wkt,
      startedAt: parsed.startedAt ?? row.date,
      endedAt: parsed.endedAt,
      // Strava's own totals use its elevation model, so prefer them over the raw GPX.
      distanceM: row.distanceM ?? measured.distanceM,
      elevGainM: row.elevGainM ?? measured.elevGainM,
      hideEnds: hideEndsFor(activity),
    });
  }
  return { planned, skipped };
}

type QueryRows = { rows?: Record<string, unknown>[] };
const rowsOf = (result: unknown) =>
  (Array.isArray(result) ? result : ((result as QueryRows).rows ?? [])) as Record<string, unknown>[];

async function findUser(handle: string): Promise<{ id: string; handle: string }> {
  const found = rowsOf(
    await getDb().execute(sql`select id, handle from users where lower(handle) = ${handle} limit 1`),
  )[0];
  if (!found) throw new Error(`No member with handle "${handle}".`);
  return { id: String(found.id), handle: String(found.handle) };
}

/** Strava IDs already imported, and start times of routes the member already has. */
async function existing(userId: string): Promise<{ imported: Set<string>; starts: number[] }> {
  const rows = rowsOf(
    await getDb().execute(sql`
      select external_source, external_id, started_at from tracks where user_id = ${userId}
    `),
  );
  const imported = new Set<string>();
  const starts: number[] = [];
  for (const row of rows) {
    if (row.external_source === STRAVA_EXPORT_SOURCE && row.external_id) imported.add(String(row.external_id));
    if (row.started_at) starts.push(new Date(String(row.started_at)).getTime());
  }
  return { imported, starts };
}

async function insertTrack(userId: string, item: Planned): Promise<boolean> {
  const name = routeTitle(item.row.name);
  const inserted = await getDb().execute(sql`
    insert into tracks (
      user_id, source, name, title, notes, activity, line, distance_m, elev_gain_m, moving_s,
      started_at, ended_at, hide_ends, external_source, external_id
    ) values (
      ${userId},
      'strava',
      ${name},
      ${cleanRouteTitle(item.row.name)},
      ${cleanRouteNotes(item.row.description)},
      ${item.activity}::activity,
      ST_GeogFromText(${item.wkt}),
      ${item.distanceM},
      ${item.elevGainM},
      ${item.row.movingS},
      ${item.startedAt}::timestamptz,
      ${item.endedAt}::timestamptz,
      ${item.hideEnds},
      ${STRAVA_EXPORT_SOURCE},
      ${item.row.id}
    )
    on conflict (external_source, external_id) do nothing
    returning id
  `);
  return rowsOf(inserted).length > 0;
}

async function main() {
  const { dir, handle, write, northeastOnly } = args();
  if (!dir || !existsSync(join(dir, 'activities.csv'))) {
    throw new Error('Pass the unzipped Strava export folder (the one with activities.csv).');
  }
  if (write && !handle) throw new Error('--write needs --handle <member handle>.');
  if (write && !isDatabaseConfigured()) throw new Error('--write needs DATABASE_URL.');

  const { planned, skipped } = plan(dir, northeastOnly);
  let toInsert = planned;
  let user: { id: string; handle: string } | null = null;

  if (handle && isDatabaseConfigured()) {
    user = await findUser(handle);
    const { imported, starts } = await existing(user.id);
    toInsert = [];
    for (const item of planned) {
      if (imported.has(item.row.id)) {
        skipped.push({ id: item.row.id, name: item.row.name, reason: 'already imported' });
        continue;
      }
      const at = item.startedAt ? new Date(item.startedAt).getTime() : null;
      if (at != null && starts.some((start) => Math.abs(start - at) <= SAME_START_S * 1000)) {
        skipped.push({ id: item.row.id, name: item.row.name, reason: 'same start as an uploaded route' });
        continue;
      }
      toInsert.push(item);
    }
  } else {
    console.log('[strava] No DATABASE_URL or --handle: reading the export only, no duplicate check.');
  }

  const byActivity = new Map<string, number>();
  for (const item of toInsert) byActivity.set(item.activity, (byActivity.get(item.activity) ?? 0) + 1);
  const outside = toInsert.filter((item) => {
    const match = /LINESTRING\(([-\d.]+) ([-\d.]+)/.exec(item.wkt);
    return match ? !isNortheast(Number(match[2]), Number(match[1])) : false;
  }).length;

  console.log(`[strava] ${write ? 'import' : 'dry-run'}${user ? ` for @${user.handle}` : ''}`);
  console.log(`[strava] to add=${toInsert.length} (${[...byActivity].map(([a, n]) => `${a} ${n}`).join(', ')})`);
  console.log(`[strava] hidden ends=${toInsert.filter((item) => item.hideEnds).length} outside Northeast=${outside}`);
  console.log(`[strava] skipped=${skipped.length}`);
  for (const skip of skipped) console.log(`  ${skip.id} ${skip.name}: ${skip.reason}`);

  if (!write) {
    console.log('Dry run only. Pass --write to insert rows.');
    return;
  }

  let added = 0;
  for (const item of toInsert) {
    if (await insertTrack(user!.id, item)) added += 1;
  }
  // The public map is cached until a tag bump, which only runs inside Next.
  console.log(`[strava] inserted=${added}. The public map shows them after the next upload or redeploy.`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => closeDb());
