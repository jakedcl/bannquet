import { unstable_cache } from 'next/cache';
import type { FishingMapPlace } from '@/lib/fishing/map-places';
import { loadFishingMapLayerData } from '@/lib/fishing/map-places';
import type { EmbedPortfolioMapPayload } from '@/lib/maps/embed-portfolio-map';
import { pointFromGeometry } from '@/lib/maps/objects/location';
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather-map-catalog.server';
import type { MapObject } from '@/lib/maps/objects/types';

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