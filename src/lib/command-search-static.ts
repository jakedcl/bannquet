import { buildCatalogMemory } from '@/lib/catalog/build-memory';
import { catalogToCommandItemsDeduped } from '@/lib/catalog/tide-command';
import { findWebcamInFiles } from '@/lib/mountain-weather/webcams-from-files';
import type { MapHubSearchItem } from '@/lib/maps/map-hub-search';
import { hubGroupToCommandCategory, type CommandSearchItem } from '@/lib/command-search';

const GAUGE_HREF = /^\/fishing\/\d+$/;

export function hubRowToCommand(row: MapHubSearchItem): CommandSearchItem | null {
  const category = hubGroupToCommandCategory(row.group);
  if (!category) return null;
  if (row.group === 'freshwater' && row.href && !GAUGE_HREF.test(row.href)) return null;
  const href = row.href?.startsWith('/') ? row.href : null;
  if (!href && category !== 'community') return null;

  let imageUrl: string | null = null;
  if (row.group === 'weather_webcam') {
    imageUrl = findWebcamInFiles(row.id)?.stillUrl ?? null;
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

/** Local catalogs only — no network, database, or live USGS/NWS geometry work. */
export function buildCommandSearchStaticCatalog(): CommandSearchItem[] {
  return catalogToCommandItemsDeduped(buildCatalogMemory());
}