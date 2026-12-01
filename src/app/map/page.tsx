import { MapPageClient } from '@/components/map/MapPageClient';
import { selectionFromMapSearchParams } from '@/components/map/MapExplorerLoader';
import { normalizeBasemap } from '@/lib/map';

export const metadata = { title: 'Map' };

export const dynamic = 'force-dynamic';

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{
    track?: string;
    post?: string;
    pin?: string;
    photo?: string;
    basemap?: string;
  }>;
}) {
  const params = await searchParams;
  const initialSelection = selectionFromMapSearchParams(params);
  const initialBasemap = normalizeBasemap(params.basemap);

  return (
    <div className="map-bleed hub fixed inset-x-0 top-[var(--bar-h)] bottom-0 z-0 overflow-hidden">
      <MapPageClient initialSelection={initialSelection} initialBasemap={initialBasemap} />
    </div>
  );
}