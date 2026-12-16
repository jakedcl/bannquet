// Full Tomvanz ↔ Bannquet sync rules: https://github.com/jakedcl/tomvanz (project docs).

import { sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { removePhotoFiles } from '@/lib/blobs';
import { bumpMapCache } from '@/lib/posts';
import { pickAdoptCandidate, type AdoptCandidate } from './adopt';
import { uploadTomvanzPhoto } from './blobs';
import { TOMVANZ_EXTERNAL_SOURCE } from './constants';
import { buildDronePilotMaps, resolvePhotoOwnerId, resolveTrackOwnerId } from './owner';
import { isSyncExcluded } from './exclusions';
import {
  elevGainFromGpxXml,
  isPublishedSanityId,
  mapSanityActivity,
  movingSeconds,
  parseSanityImageRef,
  photoAlt,
  photoCaption,
  routePointsFromSanity,
  trackLineWkt,
} from './map';
import { sanityRevIsNewer } from './rev';
import {
  fetchSanityPhoto,
  fetchSanityTrack,
  fetchSiteSettingsDrones,
  type SanityPhoto,
  type SanityTrack,
} from './sanity';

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

export type SyncOneOutcome =
  | 'created'
  | 'updated'
  | 'skipped'
  | 'adopted'
  | 'excluded'
  | 'deleted'
  | 'failed';

export type SyncOneResult = { outcome: SyncOneOutcome; detail?: string };

/** Pure gate used before hitting Sanity or the database. */
export function earlySyncGate(sanityId: string, excluded: boolean): SyncOneResult | null {
  if (!isPublishedSanityId(sanityId)) return { outcome: 'skipped', detail: 'Draft or version id.' };
  if (excluded) return { outcome: 'excluded' };
  return null;
}

type SyncedRow = {
  id: string;
  table: 'photos' | 'tracks';
  externalRev: string | null;
  blobUrl?: string | null;
  thumbUrl?: string | null;
};

async function findSyncedRow(sanityId: string): Promise<SyncedRow | null> {
  const db = getDb();
  const [photo, track] = await Promise.all([
    db.execute(sql`
      select id::text as id, external_rev, blob_url, thumb_url
      from photos
      where external_source = ${TOMVANZ_EXTERNAL_SOURCE} and external_id = ${sanityId}
      limit 1
    `),
    db.execute(sql`
      select id::text as id, external_rev
      from tracks
      where external_source = ${TOMVANZ_EXTERNAL_SOURCE} and external_id = ${sanityId}
      limit 1
    `),
  ]);
  const photoRow = asRows(photo)[0];
  if (photoRow?.id) {
    return {
      id: text(photoRow.id)!,
      table: 'photos',
      externalRev: text(photoRow.external_rev),
      blobUrl: text(photoRow.blob_url),
      thumbUrl: text(photoRow.thumb_url),
    };
  }
  const trackRow = asRows(track)[0];
  if (trackRow?.id) {
    return {
      id: text(trackRow.id)!,
      table: 'tracks',
      externalRev: text(trackRow.external_rev),
    };
  }
  return null;
}

async function deleteSyncedRow(row: SyncedRow, dryRun: boolean): Promise<void> {
  if (dryRun) return;
  const db = getDb();
  if (row.table === 'photos') {
    await db.execute(sql`delete from photos where id = ${row.id}::uuid`);
    await removePhotoFiles([row.blobUrl, row.thumbUrl]);
  } else {
    await db.execute(sql`delete from tracks where id = ${row.id}::uuid`);
  }
  bumpMapCache();
}

async function loadTrackAdoptCandidates(ownerId: string): Promise<AdoptCandidate[]> {
  const result = await getDb().execute(sql`
    select
      t.id::text as id,
      t.user_id,
      t.distance_m,
      (t.external_source is not null and t.external_id is not null) as external_linked,
      ST_Y(ST_StartPoint(t.line::geometry)) as lat,
      ST_X(ST_StartPoint(t.line::geometry)) as lng
    from tracks t
    where t.user_id = ${ownerId}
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

async function refreshPhotoRouteLinks(photoId: string, userIdChanged: boolean): Promise<void> {
  if (userIdChanged) {
    await getDb().execute(sql`delete from photo_routes where photo_id = ${photoId}::uuid`);
  }
  const { autoLinkPhoto } = await import('@/lib/photo-route-links');
  await autoLinkPhoto(photoId);
}

async function refreshTrackRouteLinks(trackId: string, userIdChanged: boolean): Promise<void> {
  if (userIdChanged) {
    await getDb().execute(sql`delete from photo_routes where track_id = ${trackId}::uuid`);
  }
  const { autoLinkTrack } = await import('@/lib/photo-route-links');
  await autoLinkTrack(trackId);
}

async function resolvePhotoUserId(doc: SanityPhoto): Promise<string> {
  const drones = await fetchSiteSettingsDrones();
  const maps = buildDronePilotMaps(drones);
  const bodySerial = doc.exif?.BodySerialNumber;
  let bodySerialNumber: string | null = null;
  if (typeof bodySerial === 'string') bodySerialNumber = bodySerial;
  return resolvePhotoOwnerId(
    {
      bodySerialNumber,
      cameraModel: doc.cameraModel,
      flight: doc.flight,
    },
    maps,
  );
}

async function syncedRowUserId(id: string, table: 'photos' | 'tracks'): Promise<string | null> {
  const result = await getDb().execute(
    table === 'photos'
      ? sql`select user_id from photos where id = ${id}::uuid`
      : sql`select user_id from tracks where id = ${id}::uuid`,
  );
  return text(asRows(result)[0]?.user_id);
}

async function syncPhoto(doc: SanityPhoto, dryRun: boolean, force: boolean): Promise<SyncOneResult> {
  const assetRef = doc.image?.asset?._ref;
  const parsed = parseSanityImageRef(assetRef ?? null);
  if (!parsed) return { outcome: 'failed', detail: 'Photo has no image asset.' };

  const ownerId = await resolvePhotoUserId(doc);
  const existing = await findSyncedRow(doc._id);
  if (existing && !force && !sanityRevIsNewer(existing.externalRev, doc._updatedAt)) {
    return { outcome: 'skipped' };
  }

  const caption = photoCaption(doc.title, doc.note);
  const alt = photoAlt(doc.title);
  const takenAt = doc.takenAt ?? null;
  const lat = doc.location?.lat;
  const lng = doc.location?.lng;
  const hasPoint = lat != null && lng != null && Number.isFinite(lat) && Number.isFinite(lng);

  if (dryRun) {
    return { outcome: existing ? 'updated' : 'created' };
  }

  const urls = await uploadTomvanzPhoto(assetRef!, parsed.hash, false);

  const db = getDb();
  if (existing) {
    const previousUserId = await syncedRowUserId(existing.id, 'photos');
    const userIdChanged = previousUserId !== ownerId;
    await db.execute(sql`
      update photos set
        user_id = ${ownerId},
        blob_url = ${urls.blobUrl},
        thumb_url = ${urls.thumbUrl},
        width = ${urls.width},
        height = ${urls.height},
        taken_at = ${takenAt}::timestamptz,
        caption = ${caption},
        alt = ${alt},
        point = ${hasPoint ? sql`ST_SetSRID(ST_MakePoint(${lng!}, ${lat!}), 4326)::geography` : null},
        point_source = ${hasPoint ? 'manual' : null},
        pin_id = null,
        external_rev = ${doc._updatedAt}
      where id = ${existing.id}::uuid
    `);
    bumpMapCache();
    await refreshPhotoRouteLinks(existing.id, userIdChanged);
    return { outcome: 'updated' };
  }

  const created = await db.execute(sql`
    insert into photos (
      user_id, blob_url, thumb_url, width, height, taken_at, point, point_source,
      caption, alt, pin_id, external_source, external_id, external_rev
    ) values (
      ${ownerId},
      ${urls.blobUrl},
      ${urls.thumbUrl},
      ${urls.width},
      ${urls.height},
      ${takenAt}::timestamptz,
      ${hasPoint ? sql`ST_SetSRID(ST_MakePoint(${lng!}, ${lat!}), 4326)::geography` : null},
      ${hasPoint ? 'manual' : null},
      ${caption},
      ${alt},
      null,
      ${TOMVANZ_EXTERNAL_SOURCE},
      ${doc._id},
      ${doc._updatedAt}
    )
    returning id::text as id
  `);
  const newPhotoId = text(asRows(created)[0]?.id);
  if (hasPoint) bumpMapCache();
  if (newPhotoId) await refreshPhotoRouteLinks(newPhotoId, false);
  return { outcome: 'created' };
}

async function syncTrack(doc: SanityTrack, dryRun: boolean, force: boolean): Promise<SyncOneResult> {
  const activity = mapSanityActivity(doc.activity);
  if (activity === 'skip') {
    return { outcome: 'failed', detail: `Skipped activity "${doc.activity ?? 'unknown'}".` };
  }

  const coordinatesJson = doc.route?.coordinates;
  if (!coordinatesJson) return { outcome: 'failed', detail: 'Track has no route coordinates.' };

  let points;
  try {
    points = routePointsFromSanity(coordinatesJson);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid route coordinates.';
    return { outcome: 'failed', detail: message };
  }

  const wkt = trackLineWkt(points);
  if (!wkt) return { outcome: 'failed', detail: 'Could not build route line.' };

  const distanceM = Math.round(num(doc.distanceMeters) ?? 0);
  const title = doc.title?.trim() || 'Route';
  const startedAt = doc.startedAt ?? null;
  const endedAt = doc.endedAt ?? null;
  const movingS = movingSeconds(doc.startedAt, doc.endedAt);

  let elevGainM: number | null = null;
  if (doc.fileUrl) {
    try {
      const gpxRes = await fetch(doc.fileUrl);
      if (gpxRes.ok) elevGainM = elevGainFromGpxXml(await gpxRes.text());
    } catch {
      elevGainM = null;
    }
  }

  const ownerId = resolveTrackOwnerId();
  const existing = await findSyncedRow(doc._id);
  if (existing && !force && !sanityRevIsNewer(existing.externalRev, doc._updatedAt)) {
    return { outcome: 'skipped' };
  }

  const start = points[0]!;
  const adoptCandidates = await loadTrackAdoptCandidates(ownerId);
  const adopt = pickAdoptCandidate(adoptCandidates, {
    lat: start.lat,
    lng: start.lng,
    distanceM,
    ownerId,
  });

  if (adopt && !existing) {
    if (dryRun) return { outcome: 'adopted', detail: adopt.id };
    await getDb().execute(sql`
      update tracks set
        external_source = ${TOMVANZ_EXTERNAL_SOURCE},
        external_id = ${doc._id},
        external_rev = ${doc._updatedAt},
        title = ${title},
        name = ${title},
        activity = ${activity}::activity,
        line = ST_GeogFromText(${wkt}),
        distance_m = ${distanceM},
        elev_gain_m = ${elevGainM},
        moving_s = ${movingS},
        started_at = ${startedAt}::timestamptz,
        ended_at = ${endedAt}::timestamptz,
        hide_ends = false
      where id = ${adopt.id}::uuid
    `);
    bumpMapCache();
    await refreshTrackRouteLinks(adopt.id, false);
    return { outcome: 'adopted', detail: adopt.id };
  }

  if (dryRun) return { outcome: existing ? 'updated' : 'created' };

  const db = getDb();
  if (existing) {
    const previousUserId = await syncedRowUserId(existing.id, 'tracks');
    const userIdChanged = previousUserId !== ownerId;
    await db.execute(sql`
      update tracks set
        user_id = ${ownerId},
        name = ${title},
        title = ${title},
        activity = ${activity}::activity,
        line = ST_GeogFromText(${wkt}),
        distance_m = ${distanceM},
        elev_gain_m = ${elevGainM},
        moving_s = ${movingS},
        started_at = ${startedAt}::timestamptz,
        ended_at = ${endedAt}::timestamptz,
        hide_ends = false,
        external_rev = ${doc._updatedAt}
      where id = ${existing.id}::uuid
    `);
    bumpMapCache();
    await refreshTrackRouteLinks(existing.id, userIdChanged);
    return { outcome: 'updated' };
  }

  const created = await db.execute(sql`
    insert into tracks (
      user_id, source, name, title, activity, line, distance_m, elev_gain_m, moving_s,
      started_at, ended_at, hide_ends, external_source, external_id, external_rev
    ) values (
      ${ownerId},
      'gpx',
      ${title},
      ${title},
      ${activity}::activity,
      ST_GeogFromText(${wkt}),
      ${distanceM},
      ${elevGainM},
      ${movingS},
      ${startedAt}::timestamptz,
      ${endedAt}::timestamptz,
      false,
      ${TOMVANZ_EXTERNAL_SOURCE},
      ${doc._id},
      ${doc._updatedAt}
    )
    returning id::text as id
  `);
  bumpMapCache();
  const trackId = text(asRows(created)[0]?.id);
  if (trackId) await refreshTrackRouteLinks(trackId, false);
  return { outcome: 'created' };
}

/** Auto-link and map cache refresh after a webhook or manual sync by Sanity document id. */
export async function postSyncSideEffects(sanityId: string): Promise<void> {
  const row = await findSyncedRow(sanityId);
  if (!row) return;
  if (row.table === 'photos') {
    const { autoLinkPhoto } = await import('@/lib/photo-route-links');
    await autoLinkPhoto(row.id);
  } else {
    const { autoLinkTrack } = await import('@/lib/photo-route-links');
    await autoLinkTrack(row.id);
  }
  bumpMapCache();
}

export async function syncOne(sanityId: string, options: { dryRun?: boolean; force?: boolean } = {}): Promise<SyncOneResult> {
  const dryRun = options.dryRun ?? false;
  const force = options.force ?? false;

  const early = earlySyncGate(sanityId, await isSyncExcluded(TOMVANZ_EXTERNAL_SOURCE, sanityId));
  if (early) return early;

  const photoOnly = await fetchSanityPhoto(sanityId);
  if (photoOnly?._id) return syncPhoto(photoOnly, dryRun, force);

  const trackOnly = await fetchSanityTrack(sanityId);
  if (trackOnly?._id) return syncTrack(trackOnly, dryRun, force);

  const existing = await findSyncedRow(sanityId);
  if (existing) {
    await deleteSyncedRow(existing, dryRun);
    return { outcome: 'deleted' };
  }

  return { outcome: 'skipped', detail: 'No published Sanity doc.' };
}
