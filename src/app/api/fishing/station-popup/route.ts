import { enrichFishingStationPopup } from '@/lib/fishing/enrich-fishing-station-popup';
import type { FishingGisKind } from '@/lib/fishing/fishing-gis-types';

const LIVE_KINDS = new Set<FishingGisKind>([
  'tide_station',
  'harbor_met',
  'harbor_water_level',
  'usgs_flow',
]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const kind = searchParams.get('kind') as FishingGisKind | null;
  const objectId = (searchParams.get('objectId') ?? '').trim();
  const lon = Number(searchParams.get('lon'));
  const lat = Number(searchParams.get('lat'));
  const name = searchParams.get('name') ?? undefined;

  if (!kind || !LIVE_KINDS.has(kind) || !objectId || !Number.isFinite(lon) || !Number.isFinite(lat)) {
    return Response.json({ error: 'kind, objectId, lon, and lat required' }, { status: 400 });
  }

  const enriched = await enrichFishingStationPopup({ kind, objectId, lon, lat, name });

  return Response.json(enriched, {
    headers: {
      'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300',
    },
  });
}