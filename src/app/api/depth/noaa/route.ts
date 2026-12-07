import { depthNoaaWmsUpstream, parseDepthBbox } from '@/lib/maps/map-depth';
import { outsideFetch } from '@/lib/outside-fetch';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const bbox = parseDepthBbox(url.searchParams.get('BBOX') ?? url.searchParams.get('bbox'));
  if (!bbox) return new Response(null, { status: 400 });

  const upstream = new URL(depthNoaaWmsUpstream());
  for (const [key, value] of url.searchParams.entries()) {
    if (key.toLowerCase() === 'bbox') {
      upstream.searchParams.set('BBOX', bbox);
      continue;
    }
    upstream.searchParams.set(key, value);
  }
  if (!upstream.searchParams.has('BBOX')) upstream.searchParams.set('BBOX', bbox);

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