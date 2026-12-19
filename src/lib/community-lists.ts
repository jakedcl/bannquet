import { sql } from 'drizzle-orm';
import { unstable_cache } from 'next/cache';
import { getDb } from '@/db';
import { derivedNearPlaceName, pinSourceBucket, type PinSourceBucket } from '@/lib/pin-derived-near';
import { MAP_TAG } from '@/lib/posts';
import { routeTitle } from '@/lib/route-title';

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

export type CommunityPinRow = {
  id: string;
  title: string;
  kind: string;
  lat: number;
  lng: number;
  near: string | null;
  who: string;
  handle: string | null;
  source: string | null;
  sourceBucket: PinSourceBucket;
};

export type CommunityRouteRow = {
  id: string;
  name: string;
  who: string;
  handle: string | null;
  date: string | null;
  activity: string;
  distanceM: number | null;
  elevGainM: number | null;
};

async function selectCommunityPins(): Promise<CommunityPinRow[]> {
  const result = await getDb().execute(sql`
    select p.id::text as id, p.title, p.kind::text as kind, p.source,
      ST_Y(p.point::geometry) as lat, ST_X(p.point::geometry) as lng,
      coalesce(nullif(u.display_name, ''), nullif(u.handle, ''), 'Friend') as who,
      u.handle
    from pins p
    left join users u on u.id = p.created_by
    where p.point is not null
    order by p.visited_on desc nulls last, p.created_at desc
  `);
  const out: CommunityPinRow[] = [];
  for (const row of asRows(result)) {
    const id = text(row.id);
    const kind = text(row.kind);
    const lat = num(row.lat);
    const lng = num(row.lng);
    if (!id || !kind || lat == null || lng == null) continue;
    const source = text(row.source);
    out.push({
      id,
      title: text(row.title) ?? 'Pin',
      kind,
      lat,
      lng,
      near: await derivedNearPlaceName(lat, lng),
      who: text(row.who) ?? 'Friend',
      handle: text(row.handle),
      source,
      sourceBucket: pinSourceBucket(source),
    });
  }
  return out;
}

async function selectCommunityRoutes(): Promise<CommunityRouteRow[]> {
  const result = await getDb().execute(sql`
    select t.id::text as id, t.title, t.activity::text as activity, t.distance_m, t.elev_gain_m,
      (coalesce(t.started_at, t.created_at) at time zone 'America/New_York')::date::text as route_date,
      coalesce(nullif(u.display_name, ''), nullif(u.handle, ''), 'Friend') as who,
      u.handle
    from tracks t
    left join users u on u.id = t.user_id
    where t.line is not null
    order by coalesce(t.started_at, t.created_at) desc
  `);
  return asRows(result).flatMap((row) => {
    const id = text(row.id);
    const activity = text(row.activity);
    if (!id || !activity) return [];
    return [{
      id,
      name: routeTitle(text(row.title)),
      who: text(row.who) ?? 'Friend',
      handle: text(row.handle),
      date: text(row.route_date),
      activity,
      distanceM: num(row.distance_m),
      elevGainM: num(row.elev_gain_m),
    }];
  });
}

// The same rows for every visitor (no coordinates, nothing viewer-specific). Pin, route and photo writes bump
// MAP_TAG; the hour covers a member renaming themselves. Without this, every crawler hit re-read both tables.
const LIST_CACHE_SECONDS = 3600;

export const listCommunityPins = unstable_cache(selectCommunityPins, ['community-pins-v1'], {
  tags: [MAP_TAG],
  revalidate: LIST_CACHE_SECONDS,
});

export const listCommunityRoutes = unstable_cache(selectCommunityRoutes, ['community-routes-v1'], {
  tags: [MAP_TAG],
  revalidate: LIST_CACHE_SECONDS,
});
