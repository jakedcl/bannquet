import { redirect } from 'next/navigation';
import { SaltwaterSpotPage } from '@/components/fishing/SaltwaterSpotPage';
import { saltwaterSpotHref } from '@/lib/fishing/saltwater-spot-href';
import { loadSaltwaterPlacesPayload } from '@/lib/fishing/saltwater-places-load';
import { shoreSpot, SHORE_SPOTS } from '@/lib/fishing/shore-spots';

export const dynamic = 'force-dynamic';

export default async function FishingSpotRoute({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const id = decodeURIComponent((await params).id);
  // Old links to a tide station's place page open the station page.
  const coops = id.match(/^coops-tide-(\d+)$/);
  if (coops) redirect(`/fishing/saltwater/station/${coops[1]}`);

  const payload = await loadSaltwaterPlacesPayload('all');
  const row = payload.rows.find((item) => item.id === id);
  // Old links to ocean areas, reefs and advisory pins (no longer spots) land on the spots table.
  if (!row) redirect('/fishing/saltwater');

  const shore = id.startsWith('shore-') ? shoreSpot(id.slice('shore-'.length)) : null;
  const path = saltwaterSpotHref(id);
  return (
    <SaltwaterSpotPage
      searchParams={await searchParams}
      spot={{
        name: row.name,
        kindLabel: row.kind,
        stateLabel: row.stateLabel,
        lat: row.lat,
        lon: row.lon,
        detail: row.status,
        waterId: shore && SHORE_SPOTS.includes(shore) ? shore.waterId : null,
        sourceName: row.sourceName,
        sourceHref: row.sourceHref,
        path,
      }}
    />
  );
}
