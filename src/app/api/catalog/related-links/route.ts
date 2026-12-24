import { loadRelatedLinksCatalogSlice } from '@/lib/maps/related-links-catalog.server';

export async function GET(): Promise<Response> {
  try {
    const slice = await loadRelatedLinksCatalogSlice();
    return Response.json(slice, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Catalog unavailable';
    return Response.json({ error: message }, { status: 503 });
  }
}
