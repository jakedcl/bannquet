import { permanentRedirect } from 'next/navigation';
import { placesIndexRedirectPathFromRecord } from '@/lib/places-index-redirect';

export const dynamic = 'force-dynamic';

/** Retired index — canonical directory is the Conditions hub Places tab. */
export default async function PointsOfInterestRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  permanentRedirect(placesIndexRedirectPathFromRecord(await searchParams));
}