import { alertFocusHref } from '@/lib/conditions/alert-focus';
import { isDatabaseConfigured } from '@/db';
import { listCommunityPins, listCommunityRoutes } from '@/lib/community-lists';
import { readNwsAlertsActiveNeSummaries } from '@/lib/mountain-weather/readers/nws-alerts-active-ne';
import { pinMapHref } from '@/lib/pin-derived-near';
import type { MapHubSearchItem } from '@/lib/maps/map-hub-search';
import type { CommandSearchItem } from '@/lib/command-search';
import { hubRowToCommand } from '@/lib/command-search-hub';
import { withCommandSearchTimeout } from '@/lib/command-search-timeout';
import { listMembersCached, listPhotosForCommandSearchCached } from '@/lib/public-reads';

function haystack(...parts: (string | null | undefined)[]): string {
  return parts
    .filter((part) => part && part.trim())
    .join(' ')
    .toLowerCase();
}

function hubRowsToCommands(rows: MapHubSearchItem[]): CommandSearchItem[] {
  const items: CommandSearchItem[] = [];
  for (const row of rows) {
    const item = hubRowToCommand(row);
    if (item) items.push(item);
  }
  return items;
}

async function loadCommunityHubRows(): Promise<MapHubSearchItem[]> {
  const items: MapHubSearchItem[] = [];
  if (!isDatabaseConfigured()) return items;

  const pins = await listCommunityPins();
  for (const row of pins) {
    items.push({
      id: row.id,
      group: 'pin',
      title: row.title,
      subtitle: row.near ?? row.who,
      href: `/pins/${row.id}`,
      mapHref: pinMapHref(row),
      search: haystack(row.title, row.who, row.handle, row.near, row.kind),
    });
  }

  const routes = await listCommunityRoutes();
  for (const row of routes) {
    items.push({
      id: row.id,
      group: 'route',
      title: row.name,
      subtitle: row.who,
      href: `/routes/${row.id}`,
      mapHref: `/map/community?track=${encodeURIComponent(row.id)}`,
      search: haystack(row.name, row.who, row.handle, row.activity, 'route'),
    });
  }

  const members = await listMembersCached();
  for (const row of members) {
    if (!row.handle) continue;
    items.push({
      id: row.id,
      group: 'member',
      title: row.name,
      subtitle: row.region,
      href: `/user/${row.handle}`,
      mapHref: null,
      search: haystack(row.name, row.handle, row.region, 'member'),
    });
  }

  return items;
}

async function loadAlertCommandItems(): Promise<CommandSearchItem[]> {
  const result = await readNwsAlertsActiveNeSummaries();
  if (result.status !== 'ok' || !result.data) return [];
  return result.data.alerts.map((alert) => ({
    id: `alert:${alert.id}`,
    title: alert.event,
    subtitle: alert.headline ?? alert.areaDesc,
    category: 'alerts' as const,
    href: alertFocusHref([alert.id]),
    mapHref: '/map?preset=weather',
    severity: alert.severity,
  }));
}

async function loadPhotoCommandItems(): Promise<CommandSearchItem[]> {
  if (!isDatabaseConfigured()) return [];
  const photos = await listPhotosForCommandSearchCached();
  return photos.map((photo) => ({
    id: `photo:${photo.id}`,
    title: photo.title,
    subtitle: photo.subtitle,
    category: 'community' as const,
    href: `/photos/${photo.id}`,
    mapHref: photo.mapHref,
    imageUrl: photo.thumbUrl,
  }));
}

/**
 * Community DB rows and live alert summaries — each slice is time-capped.
 * Pins, routes, members, and photos are the same public lists for every visitor.
 * Posts stay out of this shared index; `/api/search` merges them only for a signed-in viewer.
 */
export async function loadCommandSearchDynamicItems(): Promise<CommandSearchItem[]> {
  const [community, alerts, photos] = await Promise.all([
    withCommandSearchTimeout('community', loadCommunityHubRows().then(hubRowsToCommands), []),
    withCommandSearchTimeout('alerts', loadAlertCommandItems(), []),
    withCommandSearchTimeout('photos', loadPhotoCommandItems(), []),
  ]);
  return [...community, ...alerts, ...photos];
}