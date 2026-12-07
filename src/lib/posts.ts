import { sql } from 'drizzle-orm';
import { revalidateTag, unstable_cache, updateTag } from 'next/cache';
import { getDb, isDatabaseConfigured } from '@/db';
import { isActivity, mapColorForActivity, type Activity } from '@/lib/activities';
import { lineWkt, type PackedTrack } from '@/lib/gpx';
import { routeTitle } from '@/lib/route-title';
import { PIN_KIND_LABELS, isPinKind } from '@/lib/pin-kinds';
import { NEUTRAL_PIN_COLOR } from '@/lib/map';
import { isLatLng, isPublicBlobUrl } from '@/lib/photos';
import { oneAtATime } from '@/lib/dedupe';
import { MAP_LINE_SIMPLIFY_DEG, markerPointSql, routeCutFromSimpleSql, routeSimpleSql, shownSimplifiedLineSql } from '@/lib/route-privacy-sql';

export type MapFeatureCollection = {
  type: 'FeatureCollection';
  features: Array<{
    type: 'Feature';
    geometry: { type: 'Point'; coordinates: [number, number] } | { type: 'LineString'; coordinates: [number, number][] };
    properties: Record<string, string | number | null>;
  }>;
};

export type PreparedPhoto = {
  url: string;
  thumbUrl: string | null;
  width: number;
  height: number;
  lat: number | null;
  lng: number | null;
  source: 'exif' | 'manual' | null;
  takenAt: string | null;
};

/** A photo's location is optional. Photos without one stay off the maps. */
export function parseUploadedPhotos(raw: string): { photos: PreparedPhoto[]; error: string | null } {
  let parsed: unknown;
  try {
    parsed = raw ? JSON.parse(raw) : [];
  } catch {
    return { photos: [], error: 'Those photos did not come through. Try them again.' };
  }
  if (!Array.isArray(parsed)) return { photos: [], error: 'Those photos did not come through. Try them again.' };
  if (parsed.length > 12) return { photos: [], error: 'Keep it to 12 photos.' };

  const photos: PreparedPhoto[] = [];
  for (const item of parsed) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const url = typeof record.url === 'string' ? record.url : '';
    if (!isPublicBlobUrl(url)) return { photos: [], error: 'One photo was not stored. Try it again.' };
    const lat = typeof record.lat === 'number' ? record.lat : null;
    const lng = typeof record.lng === 'number' ? record.lng : null;
    const located = lat != null && lng != null && isLatLng(lat, lng);
    const source = record.source === 'exif' || record.source === 'manual' ? record.source : 'manual';
    const thumbRaw = typeof record.thumbUrl === 'string' ? record.thumbUrl : '';
    const thumbUrl = thumbRaw && isPublicBlobUrl(thumbRaw) ? thumbRaw : null;
    const takenRaw = typeof record.takenAt === 'string' ? record.takenAt.trim() : '';
    const takenAt = takenRaw && Number.isFinite(Date.parse(takenRaw)) ? new Date(takenRaw).toISOString() : null;
    photos.push({
      url,
      thumbUrl,
      width: photoSide(record.width),
      height: photoSide(record.height),
      lat: located ? lat : null,
      lng: located ? lng : null,
      source: located ? source : null,
      takenAt,
    });
  }
  return { photos, error: null };
}

/** Pixel size from the browser. Anything that isn't a sane whole number is stored as unknown. */
function photoSide(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 20_000 ? value : 0;
}

type QueryRows = { rows?: Record<string, unknown>[] };

function asRows(result: unknown): Record<string, unknown>[] {
  if (Array.isArray(result)) return result as Record<string, unknown>[];
  const rows = (result as QueryRows).rows;
  return rows ?? [];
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

function colorFor(activity: string | null): string {
  return activity && isActivity(activity) ? mapColorForActivity(activity) : NEUTRAL_PIN_COLOR;
}

function whoSql(aliasUser: string) {
  return sql.raw(
    `coalesce(nullif(${aliasUser}.display_name, ''), nullif(${aliasUser}.handle, ''), 'Friend')`,
  );
}

export type MapData = { points: MapFeatureCollection; lines: MapFeatureCollection };

/** Full-map reads are cached; track, pin, and photo writes call bumpMapCache(). */
export const MAP_TAG = 'map';

export function bumpMapCache(): void {
  try {
    updateTag(MAP_TAG);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!message.includes('Server Action')) throw error;
    try {
      revalidateTag(MAP_TAG, 'max');
    } catch {
      // CLI scripts have no Next.js cache. After a scripted import, POST /api/admin/map-cache.
    }
  }
}

/**
 * How far around one item a small map reaches. The maps on item pages open at zoom 12 (about 10 km across on a
 * phone), and every page view that misses the cache pays for this read in database transfer, so it stays small.
 */
export const NEAR_MAP_METERS = 8_000;
/** The nearest of each kind win when a small map is crowded (the ADK import puts ~35 pins inside 5 km). */
const NEAR_MAP_MAX_ROUTES = 15;
const NEAR_MAP_MAX_PINS = 60;
const NEAR_MAP_MAX_PHOTOS = 30;
/** Degrees (~22 m). Plenty for a map the size of a page; the route a page is about keeps the finer line below. */
const NEAR_LINE_SIMPLIFY_DEG = 0.0002;
const NEAR_ANCHOR_LINE_SIMPLIFY_DEG = MAP_LINE_SIMPLIFY_DEG;
/** The full community map is zoomed out far more often than in, so its lines are coarser too (~22 m). */
const COMMUNITY_LINE_SIMPLIFY_DEG = 0.0002;

/** What a small map is centred on: a point (photo, pin) or a whole route. */
export type MapAnchor = { lng: number; lat: number } | { routeId: string };

function anchorSql(anchor: MapAnchor) {
  return 'routeId' in anchor
    ? sql`(select line from tracks where id = ${anchor.routeId}::uuid)`
    : sql`ST_SetSRID(ST_MakePoint(${anchor.lng}, ${anchor.lat}), 4326)::geography`;
}

async function viewerOwnsHiddenEnds(viewerId: string): Promise<boolean> {
  const result = await getDb().execute(sql`
    select 1 from tracks where user_id = ${viewerId} and hide_ends limit 1
  `);
  return asRows(result).length > 0;
}

const MAP_CACHE_SECONDS = 3600;

// Writes call bumpMapCache(); the hour is the backstop for edits that don't (a member renaming themselves).
const loadCachedPublicMapData = unstable_cache(
  async () => selectMapData(null, null),
  ['map-data-v7'],
  { tags: [MAP_TAG], revalidate: MAP_CACHE_SECONDS },
);

/** `viewerId` decides who gets a hidden-ends route in full: only its owner. */
export async function loadMapData(viewerId: string | null): Promise<MapData> {
  if (viewerId && await viewerOwnsHiddenEnds(viewerId)) {
    return selectMapData(viewerId, null);
  }
  return loadCachedPublicMapData();
}

export type MapFeedPeekRow = {
  id: string;
  href: string;
  title: string;
  who: string;
  date: string | null;
  kind: 'route' | 'pin';
  pinLabel: string | null;
};

const FEED_PEEK_CACHE_LIMIT = 24;

async function selectMapFeedPeekUncached(limit: number): Promise<MapFeedPeekRow[]> {
  if (!isDatabaseConfigured()) return [];
  const cap = Math.min(Math.max(limit, 1), 50);
  const db = getDb();
  const result = await db.execute(sql`
    (
      select t.id::text as id, '/routes/' || t.id::text as href,
        t.title as raw_title,
        ${whoSql('u')} as who,
        (coalesce(t.started_at, t.created_at) at time zone 'America/New_York')::date::text as trip_date,
        'route'::text as kind, null::text as pin_kind
      from tracks t
      left join users u on u.id = t.user_id
      where t.line is not null
      order by coalesce(t.started_at, t.created_at) desc
      limit ${cap}
    )
    union all
    (
      select p.id::text, '/pins/' || p.id::text,
        coalesce(p.title, 'Pin'),
        coalesce(nullif(u.display_name, ''), nullif(u.handle, ''), 'Friend'),
        p.visited_on::text,
        'pin'::text, p.kind::text
      from pins p
      left join users u on u.id = p.created_by
      where p.point is not null
      order by p.visited_on desc nulls last, p.created_at desc
      limit ${cap}
    )
  `);
  return asRows(result)
    .map((row) => ({
      id: text(row.id) ?? '',
      href: text(row.href) ?? '',
      title: text(row.kind) === 'pin'
        ? (text(row.raw_title) ?? text(row.title) ?? 'Pin')
        : routeTitle(text(row.raw_title) ?? ''),
      who: text(row.who) ?? 'Friend',
      date: text(row.trip_date),
      kind: (text(row.kind) === 'pin' ? 'pin' : 'route') as 'route' | 'pin',
      pinLabel: text(row.pin_kind),
    }))
    .filter((row) => row.id && row.href)
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
    .slice(0, cap);
}

const loadCachedMapFeedPeek = unstable_cache(
  () => selectMapFeedPeekUncached(FEED_PEEK_CACHE_LIMIT),
  ['map-feed-peek-v2'],
  { tags: [MAP_TAG] },
);

/** Recent routes and pins for home/community previews — no GeoJSON lines or photo pins. */
export async function loadMapFeedPeek(limit = 12, viewerId: string | null = null): Promise<MapFeedPeekRow[]> {
  if (!isDatabaseConfigured()) return [];
  if (viewerId && await viewerOwnsHiddenEnds(viewerId)) {
    return selectMapFeedPeekUncached(limit);
  }
  if (limit <= FEED_PEEK_CACHE_LIMIT) {
    const rows = await loadCachedMapFeedPeek();
    return rows.slice(0, limit);
  }
  return selectMapFeedPeekUncached(limit);
}

/** Same data for every visitor who owns no hidden-ends route, so one cached copy serves them all. */
const loadCachedPublicMapDataNear = unstable_cache(
  async (anchor: MapAnchor, radiusM: number) => selectMapData(null, { anchor, radiusM }),
  ['map-near-v1'],
  { tags: [MAP_TAG], revalidate: MAP_CACHE_SECONDS },
);

/** Points are keyed to ~100 m so neighbouring pages share one cached read. */
function roundedAnchor(anchor: MapAnchor): MapAnchor {
  if ('routeId' in anchor) return anchor;
  return { lng: Math.round(anchor.lng * 1000) / 1000, lat: Math.round(anchor.lat * 1000) / 1000 };
}

/**
 * Only what sits within `radiusM` of the anchor (nearest first, capped), for the small map on an item page.
 * Like `loadMapData`, only a viewer who owns a hidden-ends route gets a private read; everyone else shares the cache.
 */
export async function loadMapDataNear(
  viewerId: string | null,
  anchor: MapAnchor,
  radiusM = NEAR_MAP_METERS,
): Promise<MapData> {
  if (viewerId && await viewerOwnsHiddenEnds(viewerId)) {
    return selectMapData(viewerId, { anchor: roundedAnchor(anchor), radiusM });
  }
  return loadCachedPublicMapDataNear(roundedAnchor(anchor), radiusM);
}

async function selectMapData(
  viewerId: string | null,
  near: { anchor: MapAnchor; radiusM: number } | null,
): Promise<MapData> {
  const db = getDb();
  // Routes test both the stored line (uses the index) and the part this viewer may see.
  const within = (column: string) => near
    ? sql` and ST_DWithin(${sql.raw(column)}, ${anchorSql(near.anchor)}, ${near.radiusM})`
    : sql``;
  const nearestFirst = (column: string, max: number) => near
    ? sql` order by ST_Distance(${sql.raw(column)}, ${anchorSql(near.anchor)}) limit ${max}`
    : sql``;
  // A small map keeps full detail only for the route it is about; the full map is one coarse pass.
  const lineTolerance = !near
    ? sql`${COMMUNITY_LINE_SIMPLIFY_DEG}::float8`
    : 'routeId' in near.anchor
      ? sql`(case when t.id = ${near.anchor.routeId}::uuid then ${NEAR_ANCHOR_LINE_SIMPLIFY_DEG}::float8 else ${NEAR_LINE_SIMPLIFY_DEG}::float8 end)`
      : sql`${NEAR_LINE_SIMPLIFY_DEG}::float8`;
  const [trackResult, photoResult, pinResult] = await Promise.all([
    db.execute(sql`
      select t.id::text as id, t.title, t.activity::text as activity,
        (coalesce(t.started_at, t.created_at) at time zone 'America/New_York')::date::text as trip_date,
        ${whoSql('u')} as who,
        ST_AsGeoJSON(shown.line, 5) as geojson,
        ST_Y(${markerPointSql()}) as lat,
        ST_X(${markerPointSql()}) as lng,
        t.distance_m, t.elev_gain_m
      from tracks t
      left join users u on u.id = t.user_id
      cross join lateral (${routeSimpleSql(lineTolerance)}) simple
      cross join lateral (${routeCutFromSimpleSql()}) cut
      cross join lateral (select ${shownSimplifiedLineSql(viewerId)} as line) shown
      where true${within('t.line')}${within('shown.line::geography')}${nearestFirst('t.line', NEAR_MAP_MAX_ROUTES)}
    `),
    db.execute(sql`
      select p.id::text as id, coalesce(p.caption, p.alt, 'Photo') as title,
        null::text as activity,
        p.taken_at::date::text as trip_date,
        coalesce(nullif(u.display_name, ''), nullif(u.handle, ''), 'Friend') as who,
        ST_Y(p.point::geometry) as lat, ST_X(p.point::geometry) as lng,
        p.blob_url, p.thumb_url, p.width, p.height
      from photos p
      left join users u on u.id = p.user_id
      where p.point is not null and p.pin_id is null${within('p.point')}${nearestFirst('p.point', NEAR_MAP_MAX_PHOTOS)}
    `),
    db.execute(sql`
      select p.id::text as id, p.title, p.activity::text as activity, p.kind::text as kind,
        p.visited_on::text as trip_date,
        coalesce(nullif(u.display_name, ''), nullif(u.handle, ''), 'Friend') as who,
        ST_Y(p.point::geometry) as lat, ST_X(p.point::geometry) as lng,
        cover.blob_url, cover.thumb_url
      from pins p
      left join users u on u.id = p.created_by
      left join lateral (
        select ph.blob_url, ph.thumb_url from photos ph
        where ph.pin_id = p.id
        order by ph.sort_order, ph.created_at
        limit 1
      ) cover on true
      where true${within('p.point')}${nearestFirst('p.point', NEAR_MAP_MAX_PINS)}
    `),
  ]);

  // The full map needs every photo's link; a small map only the few photos it shows.
  const photoRows = asRows(photoResult);
  const { loadPhotoRouteLinksForMap } = await import('@/lib/photo-route-links');
  const photoLinks = await loadPhotoRouteLinksForMap(
    viewerId,
    near ? photoRows.flatMap((row) => text(row.id) ?? []) : undefined,
  );

  const tracks = asRows(trackResult);
  const points: MapFeatureCollection['features'] = [];
  const lines: MapFeatureCollection['features'] = [];

  for (const row of tracks) {
    const id = text(row.id);
    const lat = num(row.lat);
    const lng = num(row.lng);
    const activity = text(row.activity);
    if (!id || lat == null || lng == null) continue;
    points.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lng, lat] },
      properties: {
        kind: 'route',
        title: routeTitle(text(row.title)),
        who: text(row.who) ?? 'Friend',
        date: text(row.trip_date),
        activity,
        color: colorFor(activity),
        trackId: id,
        href: `/routes/${id}`,
        distanceM: num(row.distance_m),
        elevGainM: num(row.elev_gain_m),
      },
    });
    const geojson = text(row.geojson);
    if (!geojson) continue;
    try {
      const geometry = JSON.parse(geojson) as { type: 'LineString'; coordinates: [number, number][] };
      if (geometry.type !== 'LineString') continue;
      lines.push({
        type: 'Feature',
        geometry,
        // The explorer reads a line's id and colour and nothing else (its details come from the route's point), so the
        // full map doesn't repeat them on every line. A small map's popup does read them.
        properties: near
          ? {
              trackId: id,
              color: colorFor(activity),
              title: routeTitle(text(row.title)),
              who: text(row.who) ?? 'Friend',
              date: text(row.trip_date),
              activity,
              category: '',
              href: `/routes/${id}`,
            }
          : { trackId: id, color: colorFor(activity) },
      });
    } catch {
      continue;
    }
  }

  for (const row of photoRows) {
    const id = text(row.id);
    const lat = num(row.lat);
    const lng = num(row.lng);
    if (!id || lat == null || lng == null) continue;
    const activity = text(row.activity);
    const link = photoLinks.get(id);
    points.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lng, lat] },
      properties: {
        kind: 'photo',
        title: text(row.title) ?? 'Photo',
        who: text(row.who) ?? 'Friend',
        date: text(row.trip_date),
        activity,
        color: colorFor(activity),
        trackId: '',
        href: `/photos/${id}`,
        image: text(row.blob_url),
        thumb: text(row.thumb_url),
        width: num(row.width),
        height: num(row.height),
        linkedTrackId: link?.trackId ?? '',
        linkedRouteTitle: link?.routeTitle ?? '',
      },
    });
  }

  for (const row of asRows(pinResult)) {
    const id = text(row.id);
    const lat = num(row.lat);
    const lng = num(row.lng);
    if (!id || lat == null || lng == null) continue;
    const activity = text(row.activity);
    const kind = text(row.kind);
    points.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lng, lat] },
      properties: {
        kind: 'pin',
        title: text(row.title) ?? 'Pin',
        who: text(row.who) ?? 'Friend',
        date: text(row.trip_date),
        activity,
        category: kind && isPinKind(kind) ? PIN_KIND_LABELS[kind] : '',
        color: activity && isActivity(activity) ? mapColorForActivity(activity) : mapColorForActivity('hike'),
        trackId: '',
        href: `/pins/${id}`,
        image: text(row.blob_url),
        thumb: text(row.thumb_url),
      },
    });
  }

  return {
    points: { type: 'FeatureCollection', features: points },
    lines: { type: 'FeatureCollection', features: lines },
  };
}

export async function addProfileTrack(input: {
  userId: string;
  activity: Activity;
  track: PackedTrack;
  title?: string | null;
  notes?: string | null;
  hideEnds?: boolean;
}): Promise<string> {
  const wkt = lineWkt(input.track.points);
  if (!wkt) throw new Error('That GPX needs at least two points.');
  // A repeat submit of the same GPX returns the route that's already saved.
  return oneAtATime('track', input.userId, async (tx) => {
    const existing = await tx.execute(sql`
      select id::text as id from tracks
      where user_id = ${input.userId}
        and ST_Equals(line::geometry, ST_GeogFromText(${wkt})::geometry)
      limit 1
    `);
    const existingId = text(asRows(existing)[0]?.id);
    if (existingId) return existingId;
    const inserted = await tx.execute(sql`
      insert into tracks (user_id, source, name, title, notes, activity, line, distance_m, elev_gain_m, started_at, ended_at, hide_ends)
      values (
        ${input.userId},
        'gpx',
        ${input.track.name || 'Route'},
        ${input.title ?? null},
        ${input.notes ?? null},
        ${input.activity}::activity,
        ST_GeogFromText(${wkt}),
        ${input.track.distanceM},
        ${input.track.elevGainM},
        ${input.track.startedAt ?? null}::timestamptz,
        ${input.track.endedAt ?? null}::timestamptz,
        ${input.hideEnds ?? false}
      )
      returning id::text as id
    `);
    const id = text(asRows(inserted)[0]?.id);
    if (!id) throw new Error('Could not save that route.');
    bumpMapCache();
    const { autoLinkTrack } = await import('@/lib/photo-route-links');
    await autoLinkTrack(id);
    return id;
  });
}

export async function addProfilePhotos(
  input: { userId: string; photos: PreparedPhoto[] },
): Promise<Array<{ id: string; url: string; thumbUrl: string | null }>> {
  const db = getDb();
  const saved: Array<{ id: string; url: string; thumbUrl: string | null }> = [];
  for (const [index, photo] of input.photos.entries()) {
    if (!isPublicBlobUrl(photo.url)) continue;
    const located = photo.lat != null && photo.lng != null && isLatLng(photo.lat, photo.lng);
    // A repeat submit of the same upload returns the row that already exists.
    const existing = await db.execute(sql`
      select id::text as id, thumb_url from photos
      where user_id = ${input.userId} and blob_url = ${photo.url}
      limit 1
    `);
    const existingId = text(asRows(existing)[0]?.id);
    if (existingId) {
      saved.push({ id: existingId, url: photo.url, thumbUrl: text(asRows(existing)[0]?.thumb_url) });
      continue;
    }
    const inserted = await db.execute(sql`
      insert into photos (user_id, blob_url, thumb_url, width, height, taken_at, point, point_source, sort_order, alt)
      values (
        ${input.userId},
        ${photo.url},
        ${photo.thumbUrl},
        ${photo.width || null},
        ${photo.height || null},
        ${photo.takenAt ?? null}::timestamptz,
        ${located ? sql`ST_SetSRID(ST_MakePoint(${photo.lng}, ${photo.lat}), 4326)::geography` : null},
        ${located ? photo.source : null},
        ${index},
        'Photo'
      )
      returning id::text as id
    `);
    const id = text(asRows(inserted)[0]?.id);
    if (id) {
      saved.push({ id, url: photo.url, thumbUrl: photo.thumbUrl });
      if (located) bumpMapCache();
      const { autoLinkPhoto } = await import('@/lib/photo-route-links');
      await autoLinkPhoto(id);
    }
  }
  return saved;
}

export type ProfileLibrary = {
  routes: Array<{ id: string; name: string; activity: string; distanceM: number | null; elevGainM: number | null; date: string | null}>;
  photos: Array<{ id: string; url: string; thumbUrl: string | null; caption: string | null; pinId: string | null }>;
};

export async function loadProfileLibrary(userId: string): Promise<ProfileLibrary> {
  const db = getDb();
  const [routes, photos] = await Promise.all([
    db.execute(sql`
      select id::text as id, title, activity::text as activity, distance_m, elev_gain_m,
        (coalesce(started_at, created_at) at time zone 'America/New_York')::date::text as route_date
      from tracks
      where user_id = ${userId}
      order by started_at desc nulls last, created_at desc
    `),
    db.execute(sql`
      select id::text as id, blob_url as url, thumb_url as thumb_url, caption, pin_id::text as pin_id
      from photos
      where user_id = ${userId}
      order by created_at desc
    `),
  ]);

  return {
    routes: asRows(routes).flatMap((row) => {
      const id = text(row.id);
      const activity = text(row.activity);
      if (!id || !activity) return [];
      return [{
        id,
        name: routeTitle(text(row.title)),
        activity,
        distanceM: num(row.distance_m),
        elevGainM: num(row.elev_gain_m),
        date: text(row.route_date),
      }];
    }),
    photos: asRows(photos).flatMap((row) => {
      const id = text(row.id);
      const url = text(row.url);
      if (!id || !url) return [];
      return [{
        id,
        url,
        thumbUrl: text(row.thumb_url),
        caption: text(row.caption),
        pinId: text(row.pin_id),
      }];
    }),
  };
}
