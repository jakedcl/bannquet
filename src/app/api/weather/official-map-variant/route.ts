import { resolveOfficialMapVariant } from '@/lib/mountain-weather/official-maps/read-official-maps';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const productId = searchParams.get('productId');
  const variant = searchParams.get('variant');
  if (!productId || !variant) {
    return Response.json({ error: 'productId and variant required' }, { status: 400 });
  }
  const resolved = await resolveOfficialMapVariant(productId, variant);
  if (!resolved) {
    return Response.json({ error: 'not found' }, { status: 404 });
  }
  return Response.json(resolved);
}