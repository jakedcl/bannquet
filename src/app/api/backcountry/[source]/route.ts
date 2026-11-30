import { unstable_cache } from 'next/cache';
import { backcountryZoomBucket } from '@/lib/backcountry/arcgis-query';
import { loadNyDecBackcountry } from '@/lib/backcountry/ny-dec';

export const dynamic = 'force-dynamic';

const loadNyDecCached = unstable_cache(
  async (bbox: string, zoomBucket: number) => loadNyDecBackcountry({ bbox, zoom: zoomBucket }),
  ['backcountry-ny-dec'],
  { revalidate: 86_400 },
);

export async function GET(
  request: Request,
  context: { params: Promise<{ source: string }> },
) {
  const { source } = await context.params;
  if (source !== 'ny-dec') {
    return Response.json({ error: 'Unknown backcountry source' }, { status: 404 });
  }

  const url = new URL(request.url);
  const bbox = url.searchParams.get('bbox');
  const zoom = Number(url.searchParams.get('zoom') ?? '0');
  if (!bbox || !Number.isFinite(zoom)) {
    return Response.json({ error: 'bbox and zoom are required' }, { status: 400 });
  }

  try {
    const data = await loadNyDecCached(bbox, backcountryZoomBucket(zoom));
    return Response.json(data, {
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
    });
  } catch (error) {
    console.error('backcountry ny-dec load failed', error);
    return Response.json({ error: 'Backcountry data did not load' }, { status: 502 });
  }
}