import { stationIndexRows } from '@/lib/fishing/saltwater-place';

export const dynamic = 'force-static';

export function GET() {
  return Response.json(
    { stations: stationIndexRows() },
    {
      headers: {
        'Cache-Control': 'public, max-age=86400, stale-while-revalidate=604800',
      },
    },
  );
}