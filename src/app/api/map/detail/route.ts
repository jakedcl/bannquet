import { primeRelatedLinksSlice } from '@/lib/maps/related-links-catalog.server';
import { communityItemPopupModel } from '@/lib/maps/objects/community-popup';
import { findItem, exploreData } from '@/lib/maps/map-explore';
import { mapDetailFromCatalogSelection } from '@/lib/maps/map-detail-catalog';
import {
  communityDetailSelection,
  parseMapDetailSelection,
} from '@/lib/maps/map-detail-selection';
import { popupModelToDetail } from '@/lib/maps/map-detail-types';
import { loadCommunityMapGeo } from '@/lib/maps/map-detail-community-geo';

export const revalidate = 120;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const selected = searchParams.get('selected');
  if (!selected) {
    return Response.json({ error: 'selected required' }, { status: 400 });
  }

  const parsed = parseMapDetailSelection(selected);
  if (!parsed) {
    return Response.json({ error: 'invalid selected' }, { status: 400 });
  }

  await primeRelatedLinksSlice();

  if (parsed.scope === 'catalog') {
    const detail = await mapDetailFromCatalogSelection(selected);
    if (!detail) return Response.json({ error: 'not found' }, { status: 404 });
    return Response.json(detail, {
      headers: { 'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=300' },
    });
  }

  const geo = await loadCommunityMapGeo();
  const data = exploreData(geo.points, geo.lines);
  const item = findItem(data, { kind: parsed.kind, id: parsed.id });
  if (!item) {
    return Response.json({ error: 'not found' }, { status: 404 });
  }
  const model = communityItemPopupModel(item);
  return Response.json(popupModelToDetail(model, communityDetailSelection(parsed.kind, parsed.id)), {
    headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=600' },
  });
}