import { permanentRedirect } from 'next/navigation';
import { nowSubTabHref } from '@/lib/conditions/hub-paths';

function first(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

export const dynamic = 'force-dynamic';

export default async function WeatherAlertsRedirect({
  searchParams,
}: {
  searchParams: Promise<{ where?: string | string[] }>;
}) {
  const where = first((await searchParams).where);
  permanentRedirect(nowSubTabHref('alerts', where ? { where } : {}));
}