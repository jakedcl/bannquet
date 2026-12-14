import { unstable_cache } from 'next/cache';
import { backcountryZoomBucket } from '@/lib/backcountry/arcgis-query';
import { mergeBackcountryLoads } from '@/lib/backcountry/backcountry-merge';
import { emptyBackcountryLoad, type BackcountryLoadResult } from '@/lib/backcountry/load-result';
import { backcountrySourcesForBbox } from '@/lib/backcountry/source-routing';
import { isBackcountryApiSource, type BackcountryApiSourceId } from '@/lib/backcountry/sources';
import { loadAtBackcountry } from '@/lib/backcountry/at';
import { loadMaBackcountry } from '@/lib/backcountry/ma';
import { loadNhBackcountry } from '@/lib/backcountry/nh';
import { loadNyDecBackcountry } from '@/lib/backcountry/ny-dec';
import { loadPadUsBackcountry } from '@/lib/backcountry/pad-us';
import { loadUsfsBackcountry } from '@/lib/backcountry/usfs';
import { loadVtBackcountry } from '@/lib/backcountry/vt';
import { loadCommunityBackcountry } from '@/lib/backcountry/community';

type Loader = (opts: { bbox: string; zoom: number }) => Promise<BackcountryLoadResult>;

const LOADERS: Record<Exclude<BackcountryApiSourceId, 'community'>, Loader> = {
  'ny-dec': loadNyDecBackcountry,
  at: loadAtBackcountry,
  usfs: loadUsfsBackcountry,
  'pad-us': loadPadUsBackcountry,
  nh: loadNhBackcountry,
  vt: loadVtBackcountry,
  ma: loadMaBackcountry,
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

export async function GET(request: Request) {
  const url = new URL(request.url);
  const bbox = url.searchParams.get('bbox');
  const zoom = Number(url.searchParams.get('zoom') ?? '0');
  if (!bbox || !Number.isFinite(zoom)) {
    return Response.json({ error: 'bbox and zoom are required' }, { status: 400 });
  }

  const sources = backcountrySourcesForBbox(bbox);
  const zoomBucket = backcountryZoomBucket(zoom);
  const loaded = await Promise.all(
    sources.map(async (source) => {
      if (source === 'community') {
        try {
          const body = await loadCommunityBackcountry();
          return { source, body };
        } catch {
          return { source, body: emptyBackcountryLoad() };
        }
      }
      if (!isBackcountryApiSource(source)) {
        return { source, body: emptyBackcountryLoad() };
      }
      try {
        const body = await cacheBySource[source](bbox, zoomBucket);
        return { source, body };
      } catch {
        return { source, body: emptyBackcountryLoad() };
      }
    }),
  );
  const split = mergeBackcountryLoads(loaded);
  const counts: Record<string, number> = {};
  for (const row of loaded) {
    for (const [kind, count] of Object.entries(row.body.counts ?? {})) {
      counts[kind] = (counts[kind] ?? 0) + Number(count);
    }
  }

  return Response.json(
    { split, counts, sourceCount: sources.length },
    { headers: { 'Cache-Control': 'public, max-age=3600, s-maxage=86400' } },
  );
}