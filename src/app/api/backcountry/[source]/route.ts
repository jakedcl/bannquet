import { unstable_cache } from 'next/cache';
import { backcountryZoomBucket } from '@/lib/backcountry/arcgis-query';
import { loadAtBackcountry } from '@/lib/backcountry/at';
import { emptyBackcountryLoad } from '@/lib/backcountry/load-result';
import { loadNhBackcountry } from '@/lib/backcountry/nh';
import { loadNyDecBackcountry } from '@/lib/backcountry/ny-dec';
import { loadPadUsBackcountry } from '@/lib/backcountry/pad-us';
import { backcountrySourcesForBbox } from '@/lib/backcountry/source-routing';
import { isBackcountryApiSource, type BackcountryApiSourceId } from '@/lib/backcountry/sources';
import { loadCtProtectedBackcountry } from '@/lib/backcountry/ct-protected';
import { loadMaBackcountry } from '@/lib/backcountry/ma';
import { loadPaDcnrBackcountry } from '@/lib/backcountry/pa-dcnr';
import { loadUsfsBackcountry } from '@/lib/backcountry/usfs';
import { loadVtBackcountry } from '@/lib/backcountry/vt';
import { loadCommunityBackcountry } from '@/lib/backcountry/community';
import { backcountrySourceQueryError } from '@/lib/backcountry/source-route-query';

export const dynamic = 'force-dynamic';

type Loader = (opts: { bbox: string; zoom: number }) => ReturnType<typeof loadNyDecBackcountry>;

const LOADERS: Record<Exclude<BackcountryApiSourceId, 'community'>, Loader> = {
  'ny-dec': loadNyDecBackcountry,
  at: loadAtBackcountry,
  usfs: loadUsfsBackcountry,
  'pad-us': loadPadUsBackcountry,
  nh: loadNhBackcountry,
  vt: loadVtBackcountry,
  ma: loadMaBackcountry,
  ct: loadCtProtectedBackcountry,
  'pa-dcnr': loadPaDcnrBackcountry,
};

function cachedLoader(source: Exclude<BackcountryApiSourceId, 'community'>) {
  return unstable_cache(
    async (bbox: string, zoomBucket: number) => LOADERS[source]({ bbox, zoom: zoomBucket }),
    [`backcountry-${source}`],
    { revalidate: 86_400 },
  );
}

const cacheBySource = Object.fromEntries(
  (Object.keys(LOADERS) as Exclude<BackcountryApiSourceId, 'community'>[]).map((source) => [source, cachedLoader(source)]),
) as Record<Exclude<BackcountryApiSourceId, 'community'>, ReturnType<typeof cachedLoader>>;

export async function GET(
  request: Request,
  context: { params: Promise<{ source: string }> },
) {
  const { source: raw } = await context.params;
  if (!isBackcountryApiSource(raw)) {
    return Response.json({ error: 'Unknown backcountry source' }, { status: 404 });
  }

  const url = new URL(request.url);

  if (raw === 'community') {
    try {
      const data = await loadCommunityBackcountry();
      return Response.json(data, {
        headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600' },
      });
    } catch (error) {
      console.error('backcountry community load failed', error);
      return Response.json({ error: 'Backcountry data did not load' }, { status: 502 });
    }
  }

  const queryError = backcountrySourceQueryError(raw, url);
  if (queryError) {
    return Response.json({ error: queryError }, { status: 400 });
  }
  const bbox = url.searchParams.get('bbox')!;
  const zoom = Number(url.searchParams.get('zoom') ?? '0');

  if (!backcountrySourcesForBbox(bbox).includes(raw)) {
    return Response.json(emptyBackcountryLoad(), {
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
    });
  }

  try {
    const data = await cacheBySource[raw](bbox, backcountryZoomBucket(zoom));
    return Response.json(data, {
      headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
    });
  } catch (error) {
    console.error(`backcountry ${raw} load failed`, error);
    return Response.json({ error: 'Backcountry data did not load' }, { status: 502 });
  }
}