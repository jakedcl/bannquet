import type { MapHubSearchGroup, MapHubSearchItem } from '@/lib/maps/map-hub-search';
import type { SearchIndexCard } from '@/lib/search-index/types';

function cardToMapGroup(card: SearchIndexCard): MapHubSearchGroup | null {
  if (card.type === 'place') {
    if (card.badge === 'MOUNTAIN' || card.href.startsWith('/places/') || card.href.startsWith('/peaks/')) {
      return 'weather_place';
    }
    if (card.domain === 'freshwater') return 'freshwater';
    if (card.domain === 'saltwater') return 'saltwater';
    return 'weather_place';
  }
  if (card.type === 'station') {
    if (card.domain === 'freshwater' || card.href.startsWith('/fishing/')) return 'freshwater';
    if (card.domain === 'saltwater') return 'saltwater';
    return 'weather_station';
  }
  if (card.type === 'webcam') return 'weather_webcam';
  if (card.type === 'community') {
    if (card.href.startsWith('/pins/')) return 'pin';
    if (card.href.startsWith('/routes/')) return 'route';
    if (card.href.startsWith('/user/')) return 'member';
    if (card.id.includes(':backcountry_trails:')) return 'backcountry_trails';
    if (card.id.includes(':backcountry_land:')) return 'backcountry_land';
    if (card.id.includes(':backcountry_sites:')) return 'backcountry_sites';
    if (card.href.startsWith('/peaks/')) return 'peak';
  }
  return null;
}

export function searchIndexCardToMapHub(card: SearchIndexCard): MapHubSearchItem | null {
  const group = cardToMapGroup(card);
  if (!group || !card.coords) return null;
  const hubId = card.id.replace(/^catalog:/, '').replace(/^hub:/, '');
  const search = `${card.title} ${card.subtitle ?? ''} ${(card.keywords ?? []).join(' ')}`.toLowerCase();
  return {
    id: hubId,
    group,
    title: card.title,
    subtitle: card.subtitle ?? null,
    href: card.href.startsWith('/') ? card.href : null,
    mapHref: card.mapHref ?? null,
    search,
  };
}

export function searchIndexCardsToMapHub(items: readonly SearchIndexCard[]): MapHubSearchItem[] {
  const out: MapHubSearchItem[] = [];
  const seen = new Set<string>();
  for (const card of items) {
    const row = searchIndexCardToMapHub(card);
    if (!row) continue;
    const key = `${row.group}:${row.href ?? ''}:${row.mapHref ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}