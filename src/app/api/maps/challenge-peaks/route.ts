import { challengePeaksGeoJson } from '@/lib/maps/challenge-peaks-geojson';

export async function GET(): Promise<Response> {
  const data = await challengePeaksGeoJson();
  return Response.json(data, {
    headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
  });
}
