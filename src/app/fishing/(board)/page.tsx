import { permanentRedirect, redirect } from 'next/navigation';
import { saltwaterConditionsHref, stationFromParam } from '@/lib/fishing/saltwater-place';

export const metadata = { title: 'Fishing' };

/** Retired hub — freshwater dashboard is the default entry under Conditions. */
export default async function FishingPage({
  searchParams,
}: {
  searchParams: Promise<{ site?: string; station?: string }>;
}) {
  const query = await searchParams;
  if (query.site && /^\d+$/.test(query.site)) {
    redirect(`/fishing/${query.site}`);
  }
  const station = stationFromParam(query.station);
  if (station) redirect(saltwaterConditionsHref(station));

  permanentRedirect('/fishing/freshwater');
}