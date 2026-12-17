import { sql } from 'drizzle-orm';
import { getDb } from '@/db';
import { type AttachCatalogItem, type AttachRefKind } from '@/lib/post-attach';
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

/** Pins, routes and photos a member can attach to a post. */
export async function listAttachCatalog(): Promise<AttachCatalogItem[]> {
  const db = getDb();
  const [pins, routes, photos] = await Promise.all([
    db.execute(sql`
      select p.id::text as id, p.title as label, p.created_by as owner_id,
        coalesce(nullif(u.display_name, ''), nullif(u.handle, ''), 'Friend') as owner_name
      from pins p
      left join users u on u.id = p.created_by
      order by p.created_at desc
    `),
    db.execute(sql`
      select t.id::text as id, t.title as label, t.user_id as owner_id,
        coalesce(nullif(u.display_name, ''), nullif(u.handle, ''), 'Friend') as owner_name
      from tracks t
      left join users u on u.id = t.user_id
      order by t.created_at desc
    `),
    db.execute(sql`
      select ph.id::text as id, coalesce(ph.caption, ph.alt, 'Photo') as label,
        ph.blob_url as photo_url, ph.thumb_url as photo_thumb_url,
        ph.user_id as owner_id,
        coalesce(nullif(u.display_name, ''), nullif(u.handle, ''), 'Friend') as owner_name
      from photos ph
      left join users u on u.id = ph.user_id
      order by ph.created_at desc
    `),
  ]);
  const pinsOut = asRows(pins).flatMap((row) => catalogRow(row, 'pin'));
  const routesOut = asRows(routes).flatMap((row) => catalogRow(row, 'route'));
  const photosOut = asRows(photos).flatMap((row) => catalogRow(row, 'photo'));
  return [...pinsOut, ...routesOut, ...photosOut];
}

function catalogRow(row: Record<string, unknown>, kind: AttachRefKind): AttachCatalogItem[] {
  const id = text(row.id);
  if (!id) return [];
  const href = kind === 'pin' ? `/pins/${id}` : kind === 'route' ? `/routes/${id}` : `/photos/${id}`;
  return [{
    kind,
    id,
    label: kind === 'route' ? routeTitle(text(row.label)) : (text(row.label) ?? (kind === 'pin' ? 'Pin' : 'Photo')),
    href,
    thumb: text(row.photo_thumb_url) ?? text(row.photo_url),
    photoUrl: kind === 'photo' ? text(row.photo_url) : null,
    photoThumbUrl: kind === 'photo' ? text(row.photo_thumb_url) : null,
    ownerId: text(row.owner_id),
    ownerName: text(row.owner_name) ?? 'Friend',
  }];
}