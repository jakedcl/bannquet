import { redirect } from 'next/navigation';
import { CommunityMapLoader } from '@/components/map/host/CommunityMapLoader';
import { selectionFromParams } from '@/lib/maps/map-explore';
import { pinMapHref } from '@/lib/pin-derived-near';
import { getDb, isDatabaseConfigured } from '@/db';
import { sql } from 'drizzle-orm';
import { normalizeBasemap } from '@/lib/maps/map';
import { mapPageTitle } from '@/lib/maps/map-types';
import { mapViewFromRecord } from '@/lib/maps/map-view';

export const metadata = { title: mapPageTitle('community') };

export const dynamic = 'force-dynamic';

export default async function CommunityMapPage({
  searchParams,
}: {
  searchParams: Promise<{
    track?: string;
    post?: string;
    pin?: string;
    photo?: string;
    basemap?: string;
    lat?: string;
    lng?: string;
    zoom?: string;
  }>;
}) {
  const params = await searchParams;
  if (params.pin && isDatabaseConfigured()) {
    const pinId = params.pin;
    const result = await getDb().execute(sql`
      select p.kind::text as kind, ST_Y(p.point::geometry) as lat, ST_X(p.point::geometry) as lng
      from pins p where p.id = ${pinId}::uuid and p.point is not null limit 1
    `);
    const row = (result as { rows?: Record<string, unknown>[] }).rows?.[0];
    const lat = row?.lat != null ? Number(row.lat) : NaN;
    const lng = row?.lng != null ? Number(row.lng) : NaN;
    const kind = row?.kind != null ? String(row.kind) : '';
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      redirect(pinMapHref({ id: pinId, kind, lat, lng }));
    }
  }
  const initialSelection = selectionFromParams(params);
  const initialView = mapViewFromRecord(params);
  const initialBasemap = normalizeBasemap(params.basemap);

  return (
    <CommunityMapLoader initialSelection={initialSelection} initialBasemap={initialBasemap} initialView={initialView} />
  );
}
