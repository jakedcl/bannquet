import { ConditionsHubPage } from '@/components/conditions/ConditionsHubPage';
import { HomePlacePage } from '@/components/home/HomePlacePage';
import {
  isConditionsDirectoryRequest,
  readHomePlaceCookie,
} from '@/lib/conditions/home-place';

export const metadata = { title: 'Conditions' };

export const dynamic = 'force-dynamic';
/** Sections stream in as sources answer; the project's 15 s default cut the page off mid-stream. */
export const maxDuration = 60;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const cookieSlug = await readHomePlaceCookie();
  if (isConditionsDirectoryRequest(params, cookieSlug)) {
    return <ConditionsHubPage searchParams={Promise.resolve(params)} />;
  }
  return <HomePlacePage searchParams={Promise.resolve(params)} />;
}