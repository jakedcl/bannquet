import { permanentRedirect, redirect } from 'next/navigation';
import { fishingBoardRedirect } from '@/lib/conditions/legacy-directory-redirect';
import { stationQueryParam } from '@/lib/fishing/saltwater-place';
import { stationFromParamCatalog } from '@/lib/fishing/saltwater-place.server';

export const dynamic = 'force-dynamic';

/** Retired saltwater board index — canonical list is Conditions → Places (saltwater). */
export default async function SaltwaterIndexRedirect({
  searchParams,
}: {
  searchParams: Promise<{ station?: string; state?: string; view?: string }>;
}) {
  const query = await searchParams;
  const station = await stationFromParamCatalog(query.station);
  if (station) redirect(`/fishing/saltwater/station/${encodeURIComponent(stationQueryParam(station))}`);
  permanentRedirect(fishingBoardRedirect('saltwater', query));
}