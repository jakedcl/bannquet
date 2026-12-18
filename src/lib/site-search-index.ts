import { unstable_cache } from 'next/cache';
import { buildMountains } from '@/lib/mountains';
import { loadMapHubSearchIndex } from '@/lib/maps/map-hub-search-index';
import type { MapHubSearchGroup, MapHubSearchItem } from '@/lib/maps/map-hub-search';
import { mountainWeatherPath } from '@/lib/mountain-weather/slugs';
import type { SiteSearchItem, SiteSearchKind } from '@/lib/site-search';

/**
 * The site search index, built on the server and cached for an hour.
 *
 * Static data (mountains) comes from modules. Everything dynamic (weather stations and webcams, river gauges and
 * tide stations, pins, routes, members) is read from the map hub's cached index, which already goes through the
 * `unstable_cache` list helpers, so this adds no database reads of its own. Pins, routes and members follow the
 * same visibility as their list pages (every pin and route with a location; approved members only). Fields are
 * cut to title, kind, link and place text to stay far under Next's 2 MB cache entry limit.
 */

const GROUP_KIND: Partial<Record<MapHubSearchGroup, SiteSearchKind>> = {
  weather_station: 'station',
  weather_webcam: 'webcam',
  freshwater: 'river',
  saltwater: 'saltwater',
  pin: 'pin',
  route: 'route',
  member: 'member',
};

/** River gauges have their own page at /fishing/<USGS site>; other freshwater rows link out and are skipped. */
const GAUGE_HREF = /^\/fishing\/\d+$/;

export async function mountainSearchItems(): Promise<SiteSearchItem[]> {
  const items: SiteSearchItem[] = [];
  for (const mountain of await buildMountains()) {
    const href = mountain.place
      ? mountainWeatherPath(mountain.place.state, mountain.place.sectionId, mountain.place.id)
      : mountain.peaks[0]
        ? `/peaks/${mountain.peaks[0].slug}`
        : null;
    if (!href) continue;
    const place = [
      mountain.sectionTitle,
      mountain.state ? mountain.state.toUpperCase() : null,
      mountain.elevationFt ? `${mountain.elevationFt.toLocaleString('en-US')} ft` : null,
    ].filter(Boolean);
    items.push({ t: mountain.name, k: 'mountain', h: href, p: place.length ? place.join(' · ') : null });
  }
  return items;
}

export function hubItemsToSearchItems(hub: readonly MapHubSearchItem[]): SiteSearchItem[] {
  const items: SiteSearchItem[] = [];
  for (const row of hub) {
    const kind = GROUP_KIND[row.group];
    if (!kind || !row.href || !row.href.startsWith('/')) continue;
    if (row.group === 'freshwater' && !GAUGE_HREF.test(row.href)) continue;
    items.push({ t: row.title, k: kind, h: row.href, p: row.subtitle });
  }
  return items;
}

async function buildSiteSearchIndex(): Promise<SiteSearchItem[]> {
  const items = await mountainSearchItems();
  try {
    items.push(...hubItemsToSearchItems(await loadMapHubSearchIndex()));
  } catch (error) {
    console.error('Site search index could not read the map hub index', error);
  }
  return items;
}

export const loadSiteSearchIndex = unstable_cache(buildSiteSearchIndex, ['site-search-index-v1'], {
  revalidate: 3600,
  tags: ['site-search'],
});
