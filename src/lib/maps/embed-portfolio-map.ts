import type { FishingMapPlace } from '@/lib/fishing/map-places';
import type { MapLegendGroupId, MapObject } from '@/lib/maps/objects/types';
import type { MapView } from '@/lib/maps/map-view';

export type EmbedPortfolioMapMode = 'fishing' | 'weather';

/** Layers shown on the portfolio embed fishing map (spots + river gauges, no ocean bulk). */
export const EMBED_FISHING_LEGEND_IDS: ReadonlySet<MapLegendGroupId> = new Set([
  'river',
  'usgs_flow',
  'boat_launch',
  'lake',
]);

export const EMBED_MAP_OPEN_LABEL = 'Open Bannquet';
export const EMBED_MAP_OPEN_HREF = '/map/fishing';

export type EmbedPortfolioMapPayload = {
  view: MapView;
  featured: FishingMapPlace;
  places: FishingMapPlace[];
  weatherObjects: MapObject[];
  lastUpdatedIso: string | null;
};

export function formatEmbedLastUpdated(iso: string | null, now = Date.now()): string {
  if (!iso) return 'Last updated — waiting for a live reading';
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return 'Last updated —';
  const mins = Math.round((now - ms) / 60_000);
  if (mins < 2) return 'Last updated just now';
  if (mins < 90) return `Last updated ${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `Last updated ${hours} h ago`;
  return `Last updated ${new Date(ms).toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short' })}`;
}