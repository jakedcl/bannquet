import { NextResponse } from 'next/server';
import { loadCatalogItems } from '@/lib/catalog/load';
import { nearestCatalogStationFromItems, type NearestStationKind } from '@/lib/catalog/nearest-station';

const KINDS: NearestStationKind[] = ['weather', 'river_gauge', 'tide'];

export async function GET(req: Request) {
  const url = new URL(req.url);
  const kind = url.searchParams.get('kind') as NearestStationKind | null;
  const lat = Number(url.searchParams.get('lat'));
  const lng = Number(url.searchParams.get('lng'));
  if (!kind || !KINDS.includes(kind) || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: 'kind, lat, and lng are required' }, { status: 400 });
  }
  try {
    const items = await loadCatalogItems();
    const match = nearestCatalogStationFromItems(items, kind, lat, lng);
    return NextResponse.json({ match });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Catalog unavailable';
    return NextResponse.json({ error: message }, { status: 503 });
  }
}