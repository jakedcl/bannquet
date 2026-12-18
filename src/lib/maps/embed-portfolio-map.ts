import { unstable_cache } from 'next/cache';
import type { FishingMapPlace } from '@/lib/fishing/map-places';
import { loadFishingMapLayerData } from '@/lib/fishing/map-places';
import { pointFromGeometry } from '@/lib/maps/objects/location';
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather-map-catalog.server';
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

const CACHE_SECONDS = 300;

function pickFeaturedRiver(places: FishingMapPlace[]): FishingMapPlace | null {
  const rivers = places.filter((row) => row.kind === 'River');
  const withFlow = rivers.find((row) => (row.flow ?? '').trim());
  if (withFlow) return withFlow;
  return rivers[0] ?? null;
}

function placesForEmbed(all: FishingMapPlace[]): FishingMapPlace[] {
  return all.filter((row) => row.kind === 'River' || row.kind === 'Lake');
}

async function weatherObjectsNear(lng: number, lat: number, delta = 1.75): Promise<MapObject[]> {
  return (await weatherMapObjectsFromConfig()).filter((object) => {
    if (object.type !== 'weather-station' && object.type !== 'weather-observation') return false;
    const pt = pointFromGeometry(object.geometry);
    if (!pt) return false;
    return Math.abs(pt.lng - lng) <= delta && Math.abs(pt.lat - lat) <= delta;
  });
}

async function loadEmbedPortfolioMapPayloadUncached(): Promise<EmbedPortfolioMapPayload> {
  const { places: allPlaces } = await loadFishingMapLayerData();
  const places = placesForEmbed(allPlaces);
  const featured = pickFeaturedRiver(places);
  if (!featured) {
    throw new Error('Embed map needs at least one river gauge in fishing map data');
  }
  const lastUpdatedIso = featured.flowAt ?? null;
  return {
    view: { lng: featured.lng, lat: featured.lat, zoom: 9.2 },
    featured,
    places,
    weatherObjects: await weatherObjectsNear(featured.lng, featured.lat),
    lastUpdatedIso,
  };
}

export function loadEmbedPortfolioMapPayload(): Promise<EmbedPortfolioMapPayload> {
  return unstable_cache(loadEmbedPortfolioMapPayloadUncached, ['embed-portfolio-map-v1'], {
    revalidate: CACHE_SECONDS,
  })();
}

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