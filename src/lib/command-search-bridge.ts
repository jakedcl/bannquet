import type { CommandSearchItem } from '@/lib/command-search';
import { normalizeSearchText } from '@/lib/site-search';
import type { SiteSearchItem, SiteSearchKind } from '@/lib/site-search';
import type { MapHubSearchGroup, MapHubSearchItem } from '@/lib/maps/map-hub-search';

const GAUGE_HREF = /^\/fishing\/\d+$/;

export function commandSearchHaystack(item: CommandSearchItem): string {
  return normalizeSearchText(`${item.title} ${item.subtitle ?? ''} ${item.category}`);
}

function categoryToSiteKind(item: CommandSearchItem): SiteSearchKind | null {
  switch (item.category) {
    case 'mountains':
      if (item.href.startsWith('/peaks/')) return null;
      return 'mountain';
    case 'stations':
      return 'station';
    case 'cameras':
      return 'webcam';
    case 'freshwater':
      return 'river';
    case 'saltwater':
      if (!item.href.includes('/fishing/saltwater/')) return null;
      return 'saltwater';
    case 'community':
      if (item.href.startsWith('/pins/')) return 'pin';
      if (item.href.startsWith('/routes/')) return 'route';
      if (item.href.startsWith('/user/')) return 'member';
      if (item.href.startsWith('/posts/')) return 'page';
      if (item.href.startsWith('/photos/')) return 'page';
      if (item.mapHref?.includes('/map')) return 'pin';
      return null;
    case 'pages':
      return 'page';
    case 'alerts':
      return 'page';
    default:
      return null;
  }
}

export function commandItemToSiteSearch(item: CommandSearchItem): SiteSearchItem | null {
  const kind = categoryToSiteKind(item);
  if (!kind || !item.href.startsWith('/')) return null;
  if (item.category === 'freshwater' && !GAUGE_HREF.test(item.href)) return null;
  if (item.category === 'community' && item.mapHref?.includes('/map') && !item.href.startsWith('/pins/') && !item.href.startsWith('/routes/')) {
    return null;
  }
  return { t: item.title, k: kind, h: item.href, p: item.subtitle };
}

export function commandItemsToSiteSearch(items: readonly CommandSearchItem[]): SiteSearchItem[] {
  const out: SiteSearchItem[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const row = commandItemToSiteSearch(item);
    if (!row) continue;
    const key = `${row.k}:${row.h}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}

function commandItemToMapGroup(item: CommandSearchItem): MapHubSearchGroup | null {
  if (item.href.startsWith('/peaks/')) return 'peak';
  if (item.category === 'mountains') return 'weather_place';
  if (item.category === 'freshwater') return item.href && GAUGE_HREF.test(item.href) ? 'freshwater' : null;
  if (item.category === 'saltwater') return 'saltwater';
  if (item.category === 'stations') return 'weather_station';
  if (item.category === 'cameras') return 'weather_webcam';
  if (item.href.startsWith('/pins/')) return 'pin';
  if (item.href.startsWith('/routes/')) return 'route';
  if (item.href.startsWith('/user/')) return 'member';

  const id = item.id;
  if (id.includes(':backcountry_trails:')) return 'backcountry_trails';
  if (id.includes(':backcountry_land:')) return 'backcountry_land';
  if (id.includes(':backcountry_sites:')) return 'backcountry_sites';
  if (item.category === 'community' && item.mapHref?.includes('backcountry')) {
    if (item.subtitle?.toLowerCase().includes('trail')) return 'backcountry_trails';
    return 'backcountry_land';
  }
  return null;
}

export function commandItemToMapHub(item: CommandSearchItem): MapHubSearchItem | null {
  const group = commandItemToMapGroup(item);
  if (!group) return null;
  if (group === 'freshwater' && !GAUGE_HREF.test(item.href)) return null;

  const hubId = item.id.replace(/^catalog:/, '').replace(/^hub:/, '');
  return {
    id: hubId,
    group,
    title: item.title,
    subtitle: item.subtitle,
    href: item.href.startsWith('/') ? item.href : null,
    mapHref: item.mapHref,
    search: commandSearchHaystack(item),
  };
}

export function commandItemsToMapHub(items: readonly CommandSearchItem[]): MapHubSearchItem[] {
  const out: MapHubSearchItem[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const row = commandItemToMapHub(item);
    if (!row) continue;
    const key = `${row.group}:${row.href ?? ''}:${row.mapHref ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  return out;
}
