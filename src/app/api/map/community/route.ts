import { getViewer } from '@/app/sign-in/actions';
import { isDatabaseConfigured } from '@/db';
import { loadCommunityPutIns } from '@/lib/fishing/community-put-ins';
import { loadFishingMapLayerData } from '@/lib/fishing/map-places';
import { loadMapData } from '@/lib/posts';

const EMPTY = { type: 'FeatureCollection' as const, features: [] };

/** Community map GeoJSON for client-side load (keeps the map HTML shell small). */
export async function GET(request: Request) {
  // Each map asks only for what it draws: fishing pins for the fishing map, posts and tracks for the community map.
  const profile = new URL(request.url).searchParams.get('profile');
  const wantsCommunity = profile !== 'fishing';
  const wantsFishing = profile !== 'community';
  if (!isDatabaseConfigured()) {
    return Response.json({
      points: EMPTY,
      lines: EMPTY,
      fishingPlaces: [],
      fishingParking: [],
    });
  }
  const viewer = await getViewer();
  const [data, fishingLayer, putIns] = await Promise.all([
    wantsCommunity ? loadMapData(viewer?.id ?? null) : Promise.resolve({ points: EMPTY, lines: EMPTY }),
    wantsFishing ? loadFishingMapLayerData() : Promise.resolve({ places: [], parking: [] }),
    wantsFishing ? loadCommunityPutIns() : Promise.resolve([]),
  ]);
  const points = wantsCommunity
    ? {
        ...data.points,
        features: data.points.features.filter((feature) => feature.properties?.kind !== 'pin'),
      }
    : data.points;
  return Response.json({
    points,
    lines: data.lines,
    fishingPlaces: fishingLayer.places,
    fishingParking: fishingLayer.parking,
    fishingPutIns: putIns,
  });
}