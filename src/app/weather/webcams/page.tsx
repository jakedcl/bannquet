import { permanentRedirect } from 'next/navigation';
import { webcamsHubHref } from '@/lib/conditions/hub-paths';

function parseDisplay(raw?: string | string[]): 'list' | 'cards' | 'map' {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === 'cards' || value === 'map') return value;
  return 'list';
}

export const dynamic = 'force-dynamic';

export default async function WebcamsDirectoryRedirect({
  searchParams,
}: {
  searchParams: Promise<{ display?: string | string[] }>;
}) {
  const query = await searchParams;
  permanentRedirect(webcamsHubHref(parseDisplay(query.display)));
}