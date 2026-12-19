import { catalogPeaksGeoJson } from '@/lib/maps/map-catalog-peaks';

export async function GET() {
  const data = await catalogPeaksGeoJson();
  return Response.json(data, {
    headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=3600' },
  });
}