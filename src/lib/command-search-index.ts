import { unstable_cache } from 'next/cache';
import { findWebcam } from '@/lib/mountain-weather/webcam-registry';
import { readNwsAlertsActiveNe } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { alertWhere } from '@/lib/mountain-weather/alert-where';
import { loadMapHubSearchIndex } from '@/lib/maps/map-hub-search-index';
import type { MapHubSearchItem } from '@/lib/maps/map-hub-search';
import { hubGroupToCommandCategory, type CommandSearchItem } from '@/lib/command-search';
import { mountainSearchItems } from '@/lib/site-search-index';
import type { SiteSearchItem } from '@/lib/site-search';
import { sitePageItems } from '@/lib/site-search';

const GAUGE_HREF = /^\/fishing\/\d+$/;

export function hubRowToCommand(row: MapHubSearchItem): CommandSearchItem | null {
  const category = hubGroupToCommandCategory(row.group);
  if (!category) return null;
  if (row.group === 'freshwater' && row.href && !GAUGE_HREF.test(row.href)) return null;
  const href = row.href?.startsWith('/') ? row.href : null;
  if (!href && category !== 'community') return null;

  let imageUrl: string | null = null;
  if (row.group === 'weather_webcam') {
    imageUrl = findWebcam(row.id)?.stillUrl ?? null;
  }

  return {
    id: `hub:${row.group}:${row.id}`,
    title: row.title,
    subtitle: row.subtitle,
    category,
    href: href ?? row.mapHref ?? '/map',
    mapHref: row.mapHref,
    imageUrl,
  };
}

function mountainRowToCommand(row: SiteSearchItem): CommandSearchItem {
  return {
    id: `mountain:${row.h}`,
    title: row.t,
    subtitle: row.p,
    category: 'mountains',
    href: row.h,
    mapHref: null,
  };
}

function pageRowToCommand(row: SiteSearchItem): CommandSearchItem {
  const mapHref = row.h === '/map' || row.h.startsWith('/map/') ? row.h : null;
  return {
    id: `page:${row.h}`,
    title: row.t,
    subtitle: row.p,
    category: 'pages',
    href: row.h,
    mapHref,
  };
}

async function alertRows(): Promise<CommandSearchItem[]> {
  try {
    const result = await readNwsAlertsActiveNe();
    if (result.status !== 'ok' || !result.data) return [];
    return result.data.alerts.map((alert) => ({
      id: `alert:${alert.id}`,
      title: alert.event,
      subtitle: alert.headline ?? alert.areaDesc,
      category: 'alerts' as const,
      href: `/weather/alerts?where=${alertWhere(alert.event) === 'Water' ? 'water' : 'land'}`,
      mapHref: '/map?preset=weather',
      severity: alert.severity,
    }));
  } catch (error) {
    console.error('Command search alerts index failed', error);
    return [];
  }
}

async function buildCommandSearchIndex(): Promise<CommandSearchItem[]> {
  const byHref = new Map<string, CommandSearchItem>();

  const add = (item: CommandSearchItem) => {
    const key = `${item.category}:${item.href}`;
    if (!byHref.has(key)) byHref.set(key, item);
  };

  for (const row of sitePageItems()) add(pageRowToCommand(row));
  for (const row of mountainSearchItems()) add(mountainRowToCommand(row));

  try {
    for (const hub of await loadMapHubSearchIndex()) {
      const item = hubRowToCommand(hub);
      if (item) add(item);
    }
  } catch (error) {
    console.error('Command search hub index failed', error);
  }

  for (const row of await alertRows()) add(row);

  return [...byHref.values()];
}

export const loadCommandSearchIndex = unstable_cache(buildCommandSearchIndex, ['command-search-index-v1'], {
  revalidate: 3600,
  tags: ['site-search', 'map-hub-search'],
});