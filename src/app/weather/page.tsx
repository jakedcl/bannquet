import { permanentRedirect } from 'next/navigation';
import { migrateConditionsHubHref } from '@/lib/conditions/hub-migrate';

export const dynamic = 'force-dynamic';

/** Legacy hub URL — canonical home is `/`. */
export default async function WeatherHubRedirect({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  permanentRedirect(migrateConditionsHubHref(params));
}