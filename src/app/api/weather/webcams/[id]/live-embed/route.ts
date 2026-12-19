import { loadWebcamSidebarEmbed } from '@/lib/mountain-weather/webcam-embed-load';

export const revalidate = 120;

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const id = decodeURIComponent((await params).id);
  const payload = await loadWebcamSidebarEmbed(id);
  if (!payload) {
    return Response.json({ error: 'not found' }, { status: 404 });
  }
  return Response.json(payload, {
    headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' },
  });
}