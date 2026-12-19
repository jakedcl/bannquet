import { permanentRedirect } from 'next/navigation';
import { stationsDirectoryRedirect } from '@/lib/conditions/legacy-directory-redirect';

export const dynamic = 'force-dynamic';

export default async function StationsDirectoryRedirect({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string | string[]; display?: string | string[] }>;
}) {
  permanentRedirect(stationsDirectoryRedirect(await searchParams));
}