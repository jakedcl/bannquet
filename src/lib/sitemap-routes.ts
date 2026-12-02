import { MAP_TYPES } from '@/lib/maps/map-types';
import {
  COMMUNITY_LINKS,
  FISHING_LINKS,
  MENU_SECTIONS,
  PEAK_FINDER_LINK,
  WEATHER_MENU_LINKS,
  visibleLinks,
} from '@/lib/sections';
import { MOUNTAIN_STATES } from '@/lib/mountain-weather/places';
import { mountainStateSlug } from '@/lib/mountain-weather/slugs';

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

  for (const section of MENU_SECTIONS) {
    const sectionPath = pathOnly(section.href);
    if (sectionPath) paths.add(sectionPath);
    for (const link of visibleLinks(section.links)) {
      const linkPath = pathOnly(link.href);
      if (linkPath) paths.add(linkPath);
    }
  }

  for (const link of [...COMMUNITY_LINKS, ...FISHING_LINKS, ...WEATHER_MENU_LINKS]) {
    const linkPath = pathOnly(link.href);
    if (linkPath) paths.add(linkPath);
  }

  const peakFinder = pathOnly(PEAK_FINDER_LINK.href);
  if (peakFinder) paths.add(peakFinder);

  for (const type of MAP_TYPES) {
    paths.add(type.href);
  }

  for (const state of MOUNTAIN_STATES) {
    paths.add(`/weather/${mountainStateSlug(state.code)}`);
  }

  paths.add('/sign-in');
  paths.add('/sign-up');
  paths.add('/fishing/data-sources');

  return [...paths].sort((a, b) => a.localeCompare(b));
}