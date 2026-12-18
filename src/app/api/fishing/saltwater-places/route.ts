import { loadSaltwaterPlacesPayload } from '@/lib/fishing/saltwater-places-load';

export const dynamic = 'force-dynamic';
/** Cold saltwater GIS cache may prefetch many USGS NHD keys once per deploy. */
export const maxDuration = 300;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const state = searchParams.get('state');
  const id = searchParams.get('id')?.trim();

  try {
    const payload = await loadSaltwaterPlacesPayload(state);
    if (id) {
      const row = payload.rows.find((item) => item.id === id) ?? null;
      if (!row) {
        return Response.json({ error: 'Not found' }, { status: 404 });
      }
      return Response.json(
        { row, problems: payload.problems },
        { headers: { 'Cache-Control': 'private, max-age=0, must-revalidate' } },
      );
    }
    return Response.json(payload, {
      headers: {
        'Cache-Control': `public, s-maxage=${3600}, stale-while-revalidate=21600`,
      },
    });
  } catch (error) {
    console.error('Saltwater places API failed', error);
    return Response.json({ error: 'Unavailable' }, { status: 503 });
  }
}