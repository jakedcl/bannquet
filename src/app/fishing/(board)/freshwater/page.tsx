import { permanentRedirect } from 'next/navigation';
import { fishingBoardRedirect } from '@/lib/conditions/legacy-directory-redirect';

export const dynamic = 'force-dynamic';

/** Retired freshwater board index — canonical list is Conditions → Places (freshwater). */
export default async function FreshwaterIndexRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  permanentRedirect(fishingBoardRedirect('freshwater', await searchParams));
}