import type { CommandSearchItem, CommandSearchCategory } from '@/lib/command-search';
import { normalizeSearchText } from '@/lib/site-search';
import { coordsFromMapHref } from '@/lib/search-index/coords';
import type { IndexItemDomain, IndexItemType, SearchIndexCard } from '@/lib/search-index/types';

const GAUGE_HREF = /^\/fishing\/\d+$/;

function parseState(text: string | null | undefined): string | undefined {
  if (!text) return undefined;
  const m = text.match(/\b(NY|VT|NH|ME|CT|MA|PA)\b/i);
  return m ? m[1]!.toUpperCase() : undefined;
}

function domainForCategory(category: CommandSearchCategory, href: string): IndexItemDomain | undefined {
  switch (category) {
    case 'mountains':
      return 'mountain';
    case 'freshwater':
      return GAUGE_HREF.test(href) ? 'freshwater' : 'freshwater';
    case 'saltwater':
      return 'saltwater';
    case 'stations':
      return 'weather';
    case 'cameras':
      return 'weather';
    case 'alerts':
      return 'weather';
    case 'community':
      return 'community';
    default:
      return undefined;
  }
}

function typeForCommandItem(item: CommandSearchItem): IndexItemType | null {
  if (item.category === 'pages') return null;
  if (item.category === 'alerts') return 'alert';
  if (item.category === 'cameras') return 'webcam';
  if (item.category === 'community') return 'community';
  if (item.category === 'stations') return 'station';
  if (item.category === 'mountains') return 'place';
  if (item.category === 'freshwater') return GAUGE_HREF.test(item.href) ? 'station' : 'place';
  if (item.category === 'saltwater') {
    return item.href.includes('/station/') ? 'station' : 'place';
  }
  return null;
}

function badgeForItem(item: CommandSearchItem, type: IndexItemType): string | undefined {
  if (type === 'webcam') return 'WEBCAM';
  if (type === 'alert') {
    const lower = `${item.title} ${item.subtitle ?? ''}`.toLowerCase();
    if (lower.includes('avalanche')) return item.id.includes('mwac') ? 'MWAC' : item.id.includes('nysac') ? 'NYSAC' : 'AVALANCHE';
    return 'NWS ALERT';
  }
  if (type === 'station') {
    const hint = item.subtitle?.split('·')[0]?.trim();
    return hint ? `STATION · ${hint.toUpperCase()}` : 'STATION';
  }
  if (type === 'map_image') return 'MAP';
  if (type === 'community') {
    if (item.href.startsWith('/routes/')) return 'ROUTE';
    if (item.href.startsWith('/pins/')) return 'PIN';
    if (item.href.startsWith('/photos/')) return 'PHOTO';
    if (item.href.startsWith('/user/')) return 'MEMBER';
    if (item.href.startsWith('/posts/')) return 'POST';
    return 'COMMUNITY';
  }
  if (type === 'place') {
    if (item.category === 'mountains') return 'MOUNTAIN';
    if (item.category === 'freshwater') return 'FRESHWATER';
    if (item.category === 'saltwater') return 'SALTWATER';
    return 'PLACE';
  }
  return undefined;
}

function keywordsForItem(item: CommandSearchItem): string[] {
  const parts = [item.id, item.href, item.category];
  if (item.subtitle) parts.push(item.subtitle);
  if (item.searchExtras?.length) parts.push(...item.searchExtras);
  if (item.severity) parts.push(item.severity);
  const slug = item.href.match(/\/([^/?#]+)\/?$/)?.[1];
  if (slug) parts.push(slug);
  return parts
    .map((p) => normalizeSearchText(p))
    .filter(Boolean);
}

export function commandItemToSearchIndexCard(item: CommandSearchItem): SearchIndexCard | null {
  const type = typeForCommandItem(item);
  if (!type) return null;
  const coords = coordsFromMapHref(item.mapHref);
  const state = parseState(item.subtitle);
  const domain = domainForCategory(item.category, item.href);
  let href = item.href;
  if (item.category === 'alerts' && item.id.startsWith('alert:')) {
    href = `/?tab=alerts#${item.id.slice('alert:'.length)}`;
  }

  return {
    id: item.id,
    type,
    title: item.title,
    subtitle: item.subtitle ?? undefined,
    domain,
    state,
    badge: badgeForItem(item, type),
    href,
    coords,
    keywords: keywordsForItem(item),
    mapHref: item.mapHref,
    severity: item.severity ?? null,
    imageUrl: item.imageUrl ?? null,
  };
}

function canonicalPlaceDedupeKey(card: SearchIndexCard): string | null {
  if (card.type !== 'place') return null;
  const title = normalizeSearchText(card.title);
  if (!title) return null;
  return `${title}:${card.href}`;
}

export function commandItemsToSearchIndexCards(items: readonly CommandSearchItem[]): SearchIndexCard[] {
  const out: SearchIndexCard[] = [];
  const seen = new Set<string>();
  const seenPlaceTitleHref = new Set<string>();
  for (const item of items) {
    const card = commandItemToSearchIndexCard(item);
    if (!card) continue;
    const key = `${card.type}:${card.href}`;
    if (seen.has(key)) continue;
    const placeKey = canonicalPlaceDedupeKey(card);
    if (placeKey) {
      if (seenPlaceTitleHref.has(placeKey)) continue;
      seenPlaceTitleHref.add(placeKey);
    }
    seen.add(key);
    out.push(card);
  }
  return out;
}