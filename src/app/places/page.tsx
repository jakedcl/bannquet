import { permanentRedirect } from 'next/navigation';
import { placesIndexRedirectPathFromRecord } from '@/lib/places-index-redirect';

/** Retired unified directory — mountains live at `/peaks`, fishing at `/fishing/*`. */
export default async function PlacesIndexRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  permanentRedirect(placesIndexRedirectPathFromRecord(await searchParams));
}