import { getViewer } from '@/app/sign-in/actions';
import { isDatabaseConfigured } from '@/db';
import { loadFishingMapLayerData } from '@/lib/fishing/map-places';
import { loadMapData } from '@/lib/posts';

const EMPTY = { type: 'FeatureCollection' as const, features: [] };

/** Community map GeoJSON for client-side load (keeps the map HTML shell small). */
export async function GET() {
  if (!isDatabaseConfigured()) {
    return Response.json({
      points: EMPTY,
      lines: EMPTY,
      fishingPlaces: [],
      fishingParking: [],
    });
  }
  const viewer = await getViewer();
  const [data, fishingLayer] = await Promise.all([
    loadMapData(viewer?.id ?? null),
    loadFishingMapLayerData(),
  ]);
  return Response.json({
    points: data.points,
    lines: data.lines,
    fishingPlaces: fishingLayer.places,
    fishingParking: fishingLayer.parking,
  });
}