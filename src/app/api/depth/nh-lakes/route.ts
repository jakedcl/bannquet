import { depthNhExportUpstream, parseDepthBbox } from '@/lib/maps/map-depth';
import { outsideFetch } from '@/lib/outside-fetch';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const bbox = parseDepthBbox(url.searchParams.get('bbox'));
  if (!bbox) return new Response(null, { status: 400 });

  const upstream = new URL(depthNhExportUpstream());
  upstream.searchParams.set('bbox', bbox);
  upstream.searchParams.set('bboxSR', url.searchParams.get('bboxSR') ?? '3857');
  upstream.searchParams.set('imageSR', url.searchParams.get('imageSR') ?? '3857');
  upstream.searchParams.set('size', url.searchParams.get('size') ?? '256,256');
  upstream.searchParams.set('f', 'image');
  upstream.searchParams.set('transparent', url.searchParams.get('transparent') ?? 'true');
  upstream.searchParams.set('layers', url.searchParams.get('layers') ?? 'show:0,1');

  let response: Response;
  try {
    response = await outsideFetch(upstream, {}, 12_000);
  } catch {
    return new Response(null, { status: 504 });
  }
  if (!response.ok) return new Response(null, { status: response.status });

  return new Response(response.body, {
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'image/png',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}