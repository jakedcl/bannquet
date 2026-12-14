import { sql } from 'drizzle-orm';
import { unstable_cache } from 'next/cache';
import { getDb, isDatabaseConfigured } from '@/db';
import { isPinKind, PIN_KIND_LABELS, type PinKind } from '@/lib/pin-kinds';
import { MAP_TAG } from '@/lib/posts';
import { statesForBbox } from '@/lib/backcountry/state-bbox';
import { emptyBackcountryLoad, pushFeature, type BackcountryLoadResult } from './load-result';
import type { BackcountryFeatureProperties, BackcountryKind } from './types';

const PIN_TO_BACKCOUNTRY: Record<PinKind, BackcountryKind | null> = {
  trailhead: 'trailhead',
  camp: 'campsite',
  water: 'water_source',
  view: 'vista',
  parking: 'parking',
  put_in: null,
  hazard: null,
  crag: null,
  other: null,
};

const OTHER_MEMBER_PIN_KINDS = new Set<PinKind>(['hazard', 'crag', 'other']);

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

function stateForPoint(lng: number, lat: number): string {
  const states = statesForBbox([lng - 0.05, lat - 0.05, lng + 0.05, lat + 0.05]);
  return states[0] ?? '';
}

async function selectCommunityBackcountryFeatures(): Promise<BackcountryLoadResult> {
  const result = emptyBackcountryLoad();
  if (!isDatabaseConfigured()) return result;

  const rows = await getDb().execute(sql`
    select p.id::text as id, p.title, p.kind::text as kind,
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
    where p.point is not null
  `);

  for (const row of (rows as { rows?: Record<string, unknown>[] }).rows ?? []) {
    const id = text(row.id);
    const kindRaw = text(row.kind);
    const lat = num(row.lat);
    const lng = num(row.lng);
    if (!id || !kindRaw || lat == null || lng == null || !isPinKind(kindRaw)) continue;
    const mapped = PIN_TO_BACKCOUNTRY[kindRaw];
    const otherPin = OTHER_MEMBER_PIN_KINDS.has(kindRaw);
    if (!mapped && !otherPin) continue;
    const title = text(row.title) ?? 'Pin';
    const who = text(row.who) ?? 'Friend';
    const thumb = text(row.thumb_url);
    const props: BackcountryFeatureProperties = {
      kind: otherPin ? 'member_other' : mapped!,
      name: title,
      source: 'community',
      state: stateForPoint(lng, lat),
      href: `/pins/${id}`,
      objectId: id,
      communityPinId: id,
      communityWho: who,
      communityHref: `/pins/${id}`,
      ...(otherPin ? { communityPinKind: kindRaw, pinKindLabel: PIN_KIND_LABELS[kindRaw] } : {}),
      ...(thumb ? { communityThumb: thumb } : {}),
    };
    pushFeature(result, {
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [lng, lat] },
      properties: props,
    });
  }

  return result;
}

/** Every member backcountry pin (not viewport-scoped); bumps with MAP_TAG on pin writes. */
export const loadCommunityBackcountry = unstable_cache(
  selectCommunityBackcountryFeatures,
  ['backcountry-community-v1'],
  { tags: [MAP_TAG], revalidate: 3600 },
);