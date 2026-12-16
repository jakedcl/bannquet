import { sql } from 'drizzle-orm';
import { unstable_cache } from 'next/cache';
import { getDb, isDatabaseConfigured } from '@/db';
import { MAP_TAG } from '@/lib/posts';

export type CommunityPutIn = {
  id: string;
  title: string;
  who: string;
  lat: number;
  lng: number;
  thumbUrl: string | null;
};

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

async function selectCommunityPutIns(): Promise<CommunityPutIn[]> {
  if (!isDatabaseConfigured()) return [];
  const result = await getDb().execute(sql`
    select p.id::text as id, p.title,
      ST_Y(p.point::geometry) as lat, ST_X(p.point::geometry) as lng,
      coalesce(nullif(u.display_name, ''), nullif(u.handle, ''), 'Friend') as who,
      cover.thumb_url
    from pins p
    left join users u on u.id = p.created_by
    left join lateral (
      select ph.thumb_url from photos ph
      where ph.pin_id = p.id
      order by ph.sort_order, ph.created_at
      limit 1
    ) cover on true
    where p.point is not null and p.kind = 'put_in'::pin_kind and p.source is not null
  `);
  const rows = (result as { rows?: Record<string, unknown>[] }).rows ?? [];
  return rows.flatMap((row) => {
    const id = text(row.id);
    const lat = num(row.lat);
    const lng = num(row.lng);
    if (!id || lat == null || lng == null) return [];
    return [{
      id,
      title: text(row.title) ?? 'Put-in',
      who: text(row.who) ?? 'Friend',
      lat,
      lng,
      thumbUrl: text(row.thumb_url),
    }];
  });
}

export const loadCommunityPutIns = unstable_cache(
  selectCommunityPutIns,
  ['fishing-community-put-ins-v2'],
  { tags: [MAP_TAG], revalidate: 3600 },
);