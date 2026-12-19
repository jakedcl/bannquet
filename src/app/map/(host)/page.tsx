import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { UnifiedMapLoader } from '@/components/map/host/UnifiedMapLoader';
import { weatherMapInventoryUnmapped } from '@/lib/maps/objects/weather-map-inventory';
import { weatherMapObjectsFromConfig } from '@/lib/maps/objects/weather-map-catalog.server';
import { selectionFromParams } from '@/lib/maps/map-explore';
import { pinMapHref } from '@/lib/pin-derived-near';
import { normalizeBasemap } from '@/lib/maps/map';
import { isMapBaseMode } from '@/lib/maps/map-base-mode';
import { mapViewFromRecord } from '@/lib/maps/map-view';
import { getDb, isDatabaseConfigured } from '@/db';
import { sql } from 'drizzle-orm';

export const metadata = { title: 'Map' };

export const dynamic = 'force-dynamic';

export default async function UnifiedMapPage({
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
    preset?: string;
    layers?: string;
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
  const basemap = normalizeBasemap(params.basemap);
  const initialBasemap = basemap && isMapBaseMode(basemap) ? basemap : null;

  return (
    <Suspense fallback={<div className="h-full w-full animate-pulse bg-surface-gray" aria-busy="true" aria-label="Loading map" />}>
      <UnifiedMapLoader
        staticWeatherObjects={await weatherMapObjectsFromConfig()}
        unmappedWeatherRows={weatherMapInventoryUnmapped()}
        initialSelection={initialSelection}
        initialBasemap={initialBasemap}
        initialView={initialView}
      />
    </Suspense>
  );
}