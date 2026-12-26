import type { MapHubSearchItem } from '@/lib/maps/map-hub-search';
import { hubGroupToCommandCategory, type CommandSearchItem } from '@/lib/command-search';

const GAUGE_HREF = /^\/fishing\/\d+$/;

/** Convert a map hub search row into a Cmd+K item. Webcam stills come from the catalog row. */
export function hubRowToCommand(row: MapHubSearchItem): CommandSearchItem | null {
  const category = hubGroupToCommandCategory(row.group);
  if (!category) return null;
  if (row.group === 'freshwater' && row.href && !GAUGE_HREF.test(row.href)) return null;
  const href = row.href?.startsWith('/') ? row.href : null;
  if (!href && category !== 'community') return null;

  return {
    id: `hub:${row.group}:${row.id}`,
    title: row.title,
    subtitle: row.subtitle,
    category,
    href: href ?? row.mapHref ?? '/map',
    mapHref: row.mapHref,
    imageUrl: row.group === 'weather_webcam' ? (row.stillUrl ?? null) : null,
  };
}
