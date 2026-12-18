import {
  compassCctvJpeg,
  type CompassCctvNetwork,
} from '@/lib/mountain-weather/readers/compass-ne-cctv';

const NETWORKS = new Set<CompassCctvNetwork>(['Maine', 'NewHampshire', 'Vermont']);

export async function GET(req: Request) {
  const url = new URL(req.url);
  const network = url.searchParams.get('network') as CompassCctvNetwork | null;
  const cameraId = url.searchParams.get('id')?.trim() ?? '';
  if (!network || !NETWORKS.has(network) || !cameraId) {
    return new Response('Missing network or camera id', { status: 400 });
  }

  const frame = await compassCctvJpeg(network, cameraId);
  if (!frame) return new Response('Snapshot not available', { status: 404 });

  return new Response(new Uint8Array(frame.jpeg), {
    status: 200,
    headers: {
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'public, max-age=120, s-maxage=120, stale-while-revalidate=300',
      ...(frame.issuedAt ? { 'Last-Modified': new Date(frame.issuedAt).toUTCString() } : {}),
    },
  });
}