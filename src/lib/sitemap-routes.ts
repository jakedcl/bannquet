import { MAP_TYPES } from '@/lib/maps/map-types';
import {
  COMMUNITY_LINKS,
  FISHING_LINKS,
  SITE_HUB_LINKS,
  PEAK_FINDER_LINK,
  WEATHER_MENU_LINKS,
} from '@/lib/sections';

function pathOnly(href: string): string | null {
  const trimmed = href.trim();
  if (!trimmed.startsWith('/')) return null;
  const base = trimmed.split('?')[0]?.split('#')[0]?.trim();
  if (!base) return null;
  return base;
}

/** Public static URLs safe to list in /sitemap.xml (no dynamic [id] segments). */
export function publicSitemapPaths(): string[] {
  const paths = new Set<string>(['/']);

  for (const link of [...SITE_HUB_LINKS, ...COMMUNITY_LINKS, ...FISHING_LINKS, ...WEATHER_MENU_LINKS]) {
    const linkPath = pathOnly(link.href);
    if (linkPath) paths.add(linkPath);
  }

  const peakFinder = pathOnly(PEAK_FINDER_LINK.href);
  if (peakFinder) paths.add(peakFinder);

  for (const type of MAP_TYPES) {
    paths.add(type.href);
  }


  paths.add('/sign-in');
  paths.add('/sign-up');
  paths.add('/sources');

  return [...paths].sort((a, b) => a.localeCompare(b));
}