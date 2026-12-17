import { unstable_cache } from 'next/cache';
import { loadMapData } from '@/lib/posts';

/** Cached community GeoJSON for on-demand drawer detail (public read, same as the map route). */
export const loadCommunityMapGeo = unstable_cache(
  async () => {
    const data = await loadMapData(null);
    return { points: data.points, lines: data.lines };
  },
  ['map-detail-community-geo-v1'],
  { revalidate: 3600, tags: ['map'] },
);