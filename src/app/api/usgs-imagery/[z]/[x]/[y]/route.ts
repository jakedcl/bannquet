import { outsideFetch } from '@/lib/outside-fetch';
import { USGS_IMAGERY_TILES } from '@/lib/map';

export const dynamic = 'force-dynamic';

/** 1×1 transparent PNG so OpenFreeMap underlays show through when USGS has no tile. */
const TRANSPARENT_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChAGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

function tileIndex(value: string, zoom: number): number | null {
  if (!/^\d+$/.test(value)) return null;
  const index = Number(value);
  const limit = 2 ** zoom;
  if (!Number.isInteger(index) || index < 0 || index >= limit) return null;
  return index;
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ z: string; x: string; y: string }> },
) {
  const { z, x, y } = await context.params;
  if (!/^\d+$/.test(z)) return new Response(null, { status: 400 });
  const zoom = Number(z);
  if (zoom < 0 || zoom > 17) return new Response(null, { status: 400 });
  const tileX = tileIndex(x, zoom);
  const tileY = tileIndex(y.replace(/\.png$/, ''), zoom);
  if (tileX == null || tileY == null) return new Response(null, { status: 400 });

  const url = USGS_IMAGERY_TILES.replace('{z}', String(zoom))
    .replace('{x}', String(tileX))
    .replace('{y}', String(tileY));

  let upstream: Response;
  try {
    upstream = await outsideFetch(url, {}, 8_000);
  } catch {
    return new Response(TRANSPARENT_PNG, {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600' },
    });
  }

  if (!upstream.ok) {
    return new Response(TRANSPARENT_PNG, {
      headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=3600' },
    });
  }

  return new Response(upstream.body, {
    headers: {
      'Content-Type': upstream.headers.get('Content-Type') ?? 'image/png',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}