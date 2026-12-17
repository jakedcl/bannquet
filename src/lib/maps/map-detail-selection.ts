import type { ItemKind } from '@/lib/maps/map-explore';

/** URL `?selected=` values: catalog primary keys or community members. */
export type MapDetailSelection =
  | { scope: 'catalog'; id: string }
  | { scope: 'community'; kind: ItemKind; id: string };

const COMMUNITY_PREFIX: Record<ItemKind, string> = {
  pin: 'pin',
  route: 'route',
  photo: 'photo',
};

export function formatMapDetailSelection(selection: MapDetailSelection): string {
  if (selection.scope === 'catalog') return selection.id;
  return `${COMMUNITY_PREFIX[selection.kind]}:${selection.id}`;
}

export function parseMapDetailSelection(raw: string | null | undefined): MapDetailSelection | null {
  const value = raw?.trim();
  if (!value) return null;
  const colon = value.indexOf(':');
  if (colon <= 0) return null;
  const head = value.slice(0, colon);
  const tail = value.slice(colon + 1);
  if (!tail) return null;
  if (head === 'pin' || head === 'route' || head === 'photo') {
    return { scope: 'community', kind: head, id: tail };
  }
  return { scope: 'catalog', id: value };
}

export function communityDetailSelection(kind: ItemKind, id: string): MapDetailSelection {
  return { scope: 'community', kind, id };
}