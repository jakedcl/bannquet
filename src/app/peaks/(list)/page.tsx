import { permanentRedirect } from 'next/navigation';
import { peaksDirectoryRedirect } from '@/lib/conditions/legacy-directory-redirect';

export const dynamic = 'force-dynamic';

/** Retired mountains index — canonical list is Conditions → Places (mountains). */
export default async function MountainsIndexRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  permanentRedirect(peaksDirectoryRedirect(await searchParams));
}