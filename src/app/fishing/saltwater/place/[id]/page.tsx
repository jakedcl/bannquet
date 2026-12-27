import { redirect } from 'next/navigation';
import { SaltwaterSpotPage } from '@/components/fishing/SaltwaterSpotPage';
import { saltwaterSpotHref } from '@/lib/fishing/saltwater-spot-href';
import { freshwaterHrefForReclassifiedGisSpot } from '@/lib/fishing/saltwater-reclassified-redirect';
import { loadSaltwaterPlaceById } from '@/lib/fishing/saltwater-places-load';
import { shoreSpot, SHORE_SPOTS } from '@/lib/fishing/shore-spots';

export const dynamic = 'force-dynamic';
/** Sections stream in as sources answer; the project's 15 s default cut the page off mid-stream. */
export const maxDuration = 60;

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

  const row = await loadSaltwaterPlaceById(id);
  if (!row) {
    const fromFreshwater = freshwaterHrefForReclassifiedGisSpot(id, '');
    if (fromFreshwater) redirect(fromFreshwater);
    // Ocean areas, reefs, advisory pins, and unknown ids land on the spots table.
    redirect('/fishing/saltwater');
  }

  const shore = id.startsWith('shore-') ? shoreSpot(id.slice('shore-'.length)) : null;
  const path = saltwaterSpotHref(id);
  return (
    <SaltwaterSpotPage
      searchParams={await searchParams}
      spot={{
        catalogPlaceId: id,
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
