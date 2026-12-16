import { sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { bumpMapCache } from '@/lib/posts';
import { pickAdoptCandidate, type AdoptCandidate } from './adopt';
import {
  JAKE_OWNER_ID,
  JOHN_OWNER_ID,
  TOMVANZ_EXTERNAL_SOURCE,
} from './constants';

type QueryRows = { rows?: Record<string, unknown>[] };

function asRows(result: unknown): Record<string, unknown>[] {
  if (Array.isArray(result)) return result as Record<string, unknown>[];
  return (result as QueryRows).rows ?? [];
}

function text(value: unknown): string | null {
  if (value == null) return null;
  const next = String(value);
  return next.length > 0 ? next : null;
}

function num(value: unknown): number | null {
  if (value == null || value === '') return null;
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Sanity `external_id` values for John Communipaw photos currently under @tomvans. */
export const JOHN_COMMUNIPAW_PHOTO_EXTERNAL_IDS = [
  'L1NDcRTm5GT75efDPs2HIk',
  'L1NDcRTm5GT75efDPs2HKU',
  'opAQJbWexUME6bPk1iI34M',
] as const;

/** Sanity `external_id` values for Jake Mavic Air photos currently under @tomvans. */
export const JAKE_MAVIC_AIR_PHOTO_EXTERNAL_IDS = [
  'photo-b5fa4d7c-1b93-4954-9b96-631cd1997b82',
  'v964PbiXaMAUypucizxo7o',
  '4FPAdINQZLmIJMxhzKzNma',
] as const;

/** Tomvanz-synced tracks under @tomvans that overlap Jake's existing @jakedcl routes. */
export const JAKE_TRACK_DEDUP_EXTERNAL_IDS = [
  '62d93196-0684-4d2b-8608-bee495995fe0',
  'L1NDcRTm5GT75efDPs2c9G',
  '508a35a1-9321-4890-8e5a-e8db5e12f658',
  '35e93658-a5d6-49d4-acfb-7a138b5b3d66',
  '3b385e12-3cc9-422e-ba6e-11dc6022c546',
  '18fbc1ac-90b3-49f2-8c39-656bbd509c19',
  'M0n8eZKV3M6veliSVEIIk1',
  'cb928bd0-d25d-4543-8eb6-79c416858bd0',
  'L1NDcRTm5GT75efDPs2dBi',
  '9b00facb-5bcf-47de-bcb9-c6ace8a067e2',
  'M0n8eZKV3M6veliSVET5gD',
  '4e721942-f575-4d05-8d91-f52e476ef241',
] as const;

export type MigrationPlanLine =
  | { kind: 'photo_reassign'; externalId: string; targetUser: '@giaconajo' | '@jakedcl'; photoId: string | null }
  | {
      kind: 'track_dedup';
      externalId: string;
      action: 'link_external_to_jake_route' | 'reassign_track_to_jake';
      tomTrackId: string | null;
      jakeTrackId: string | null;
      postRouteCount: number;
    }
  | { kind: 'unchanged'; note: string };

async function findSyncedPhoto(externalId: string): Promise<{ id: string; userId: string | null } | null> {
  const result = await getDb().execute(sql`
    select id::text as id, user_id
    from photos
    where external_source = ${TOMVANZ_EXTERNAL_SOURCE} and external_id = ${externalId}
    limit 1
  `);
  const row = asRows(result)[0];
  if (!row?.id) return null;
  return { id: text(row.id)!, userId: text(row.user_id) };
}

type TomTrackRow = {
  id: string;
  userId: string | null;
  distanceM: number;
  lat: number;
  lng: number;
  externalRev: string | null;
};

async function findTomvanzTrack(externalId: string): Promise<TomTrackRow | null> {
  const result = await getDb().execute(sql`
    select
      id::text as id,
      user_id,
      distance_m,
      external_rev,
      ST_Y(ST_StartPoint(line::geometry)) as lat,
      ST_X(ST_StartPoint(line::geometry)) as lng
    from tracks
    where external_source = ${TOMVANZ_EXTERNAL_SOURCE}
      and external_id = ${externalId}
    limit 1
  `);
  const row = asRows(result)[0];
  const lat = num(row?.lat);
  const lng = num(row?.lng);
  const distanceM = num(row?.distance_m);
  if (!row?.id || lat == null || lng == null || distanceM == null) return null;
  return {
    id: text(row.id)!,
    userId: text(row.user_id),
    distanceM: Math.round(distanceM),
    lat,
    lng,
    externalRev: text(row.external_rev),
  };
}

async function loadJakeAdoptCandidates(): Promise<AdoptCandidate[]> {
  const result = await getDb().execute(sql`
    select
      t.id::text as id,
      t.user_id,
      t.distance_m,
      (t.external_source is not null and t.external_id is not null) as external_linked,
      ST_Y(ST_StartPoint(t.line::geometry)) as lat,
      ST_X(ST_StartPoint(t.line::geometry)) as lng
    from tracks t
    where t.user_id = ${JAKE_OWNER_ID}
  `);
  return asRows(result).flatMap((row) => {
    const lat = num(row.lat);
    const lng = num(row.lng);
    const distanceM = num(row.distance_m);
    const ownerId = text(row.user_id);
    if (lat == null || lng == null || distanceM == null || !ownerId) return [];
    return [{
      id: text(row.id)!,
      lat,
      lng,
      distanceM: Math.round(distanceM),
      ownerId,
      externalLinked: Boolean(row.external_linked),
    }];
  });
}

async function postRouteCount(trackId: string): Promise<number> {
  const result = await getDb().execute(sql`
    select count(*)::int as n from post_routes where track_id = ${trackId}::uuid
  `);
  return num(asRows(result)[0]?.n) ?? 0;
}

export async function buildLegacyOwnerMigrationPlan(): Promise<MigrationPlanLine[]> {
  const lines: MigrationPlanLine[] = [];
  const jakeCandidates = await loadJakeAdoptCandidates();

  for (const externalId of JOHN_COMMUNIPAW_PHOTO_EXTERNAL_IDS) {
    const photo = await findSyncedPhoto(externalId);
    lines.push({
      kind: 'photo_reassign',
      externalId,
      targetUser: '@giaconajo',
      photoId: photo?.id ?? null,
    });
  }

  for (const externalId of JAKE_MAVIC_AIR_PHOTO_EXTERNAL_IDS) {
    const photo = await findSyncedPhoto(externalId);
    lines.push({
      kind: 'photo_reassign',
      externalId,
      targetUser: '@jakedcl',
      photoId: photo?.id ?? null,
    });
  }

  for (const externalId of JAKE_TRACK_DEDUP_EXTERNAL_IDS) {
    const tom = await findTomvanzTrack(externalId);
    if (!tom) {
      lines.push({
        kind: 'track_dedup',
        externalId,
        action: 'reassign_track_to_jake',
        tomTrackId: null,
        jakeTrackId: null,
        postRouteCount: 0,
      });
      continue;
    }
    const posts = await postRouteCount(tom.id);
    const adopt = pickAdoptCandidate(jakeCandidates, {
      lat: tom.lat,
      lng: tom.lng,
      distanceM: tom.distanceM,
      ownerId: JAKE_OWNER_ID,
    });
    if (adopt && posts === 0) {
      lines.push({
        kind: 'track_dedup',
        externalId,
        action: 'link_external_to_jake_route',
        tomTrackId: tom.id,
        jakeTrackId: adopt.id,
        postRouteCount: posts,
      });
    } else {
      lines.push({
        kind: 'track_dedup',
        externalId,
        action: 'reassign_track_to_jake',
        tomTrackId: tom.id,
        jakeTrackId: adopt?.id ?? null,
        postRouteCount: posts,
      });
    }
  }

  lines.push({
    kind: 'unchanged',
    note:
      'Leaves 139 iPhone photos, 17 ambiguous Mini 3 photos, and M0n8eZKV3M6veliSVBFGyN (Center City) under @tomvans.',
  });

  return lines;
}

async function reassignPhoto(photoId: string, targetUserId: string): Promise<void> {
  const db = getDb();
  await db.execute(sql`
    update photos set user_id = ${targetUserId} where id = ${photoId}::uuid
  `);
  await db.execute(sql`delete from photo_routes where photo_id = ${photoId}::uuid`);
  const { autoLinkPhoto } = await import('@/lib/photo-route-links');
  await autoLinkPhoto(photoId);
  bumpMapCache();
}

async function linkTomvanzExternalToJakeRoute(tom: TomTrackRow, jakeTrackId: string, externalId: string): Promise<void> {
  const db = getDb();
  await db.execute(sql`
    update tracks set
      external_source = ${TOMVANZ_EXTERNAL_SOURCE},
      external_id = ${externalId},
      external_rev = ${tom.externalRev}
    where id = ${jakeTrackId}::uuid
      and external_source is null
      and external_id is null
  `);
  await db.execute(sql`delete from photo_routes where track_id = ${tom.id}::uuid`);
  await db.execute(sql`delete from photo_route_unlinks where track_id = ${tom.id}::uuid`);
  await db.execute(sql`delete from tracks where id = ${tom.id}::uuid`);
  const { autoLinkTrack } = await import('@/lib/photo-route-links');
  await autoLinkTrack(jakeTrackId);
  bumpMapCache();
}

async function reassignTrackToJake(tomTrackId: string): Promise<void> {
  const db = getDb();
  await db.execute(sql`
    update tracks set user_id = ${JAKE_OWNER_ID} where id = ${tomTrackId}::uuid
  `);
  await db.execute(sql`delete from photo_routes where track_id = ${tomTrackId}::uuid`);
  const { autoLinkTrack } = await import('@/lib/photo-route-links');
  await autoLinkTrack(tomTrackId);
  bumpMapCache();
}

export function formatMigrationPlan(lines: MigrationPlanLine[]): string {
  const out: string[] = ['[tomvanz-owner-migration] dry-run plan', ''];
  for (const line of lines) {
    if (line.kind === 'photo_reassign') {
      out.push(
        `PHOTO ${line.externalId} → ${line.targetUser}${line.photoId ? ` (photo ${line.photoId})` : ' (not found)'}`,
      );
    } else if (line.kind === 'track_dedup') {
      if (line.action === 'link_external_to_jake_route') {
        out.push(
          `TRACK ${line.externalId}: link tomvanz external onto Jake route ${line.jakeTrackId}, delete @tomvans duplicate ${line.tomTrackId}`,
        );
      } else {
        out.push(
          `TRACK ${line.externalId}: reassign ${line.tomTrackId ?? 'missing'} to @jakedcl` +
            (line.jakeTrackId ? ` (Jake match ${line.jakeTrackId} but ${line.postRouteCount} post_routes)` : '') +
            (line.postRouteCount > 0 ? ` [${line.postRouteCount} post_routes]` : ''),
        );
      }
    } else {
      out.push(`NOTE: ${line.note}`);
    }
  }
  return out.join('\n');
}

export async function runLegacyOwnerMigration(apply: boolean): Promise<MigrationPlanLine[]> {
  const plan = await buildLegacyOwnerMigrationPlan();
  if (!apply) return plan;

  const johnId = JOHN_OWNER_ID;
  const jakeId = JAKE_OWNER_ID;

  for (const line of plan) {
    if (line.kind === 'photo_reassign') {
      if (!line.photoId) continue;
      const target = line.targetUser === '@giaconajo' ? johnId : jakeId;
      await reassignPhoto(line.photoId, target);
    } else if (line.kind === 'track_dedup') {
      if (!line.tomTrackId) continue;
      const tom = await findTomvanzTrack(line.externalId);
      if (!tom) continue;
      if (line.action === 'link_external_to_jake_route' && line.jakeTrackId) {
        await linkTomvanzExternalToJakeRoute(tom, line.jakeTrackId, line.externalId);
      } else {
        await reassignTrackToJake(tom.id);
      }
    }
  }

  return plan;
}