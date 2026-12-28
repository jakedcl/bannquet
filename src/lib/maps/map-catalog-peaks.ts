import { unstable_cache } from 'next/cache';
import { CATALOG_CACHE_VERSION } from '@/lib/catalog/wrap-request-cache';
import type { FeatureCollection, Point } from 'geojson';
import { allMountainPlaces } from '@/lib/mountain-weather/places';

/** Catalog summits and trailheads for the Hybrid peak label layer (from Postgres catalog blobs). */
export async function catalogPeaksGeoJson(): Promise<FeatureCollection<Point>> {
  return unstable_cache(
    async () => {
      const places = await allMountainPlaces();
      const features: FeatureCollection<Point>['features'] = places.map((place) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [place.lng, place.lat] },
        properties: { name: place.name, elevFt: place.elevationFt },
      }));
      return { type: 'FeatureCollection' as const, features };
    },
    ['catalog-peaks-geojson-v1', CATALOG_CACHE_VERSION],
    { revalidate: 3600, tags: ['catalog'] },
  )();
}