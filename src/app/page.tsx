import type { Metadata } from 'next';
import { ConditionsHubPage } from '@/components/conditions/ConditionsHubPage';
import { HomePlacePage } from '@/components/home/HomePlacePage';
import {
  isConditionsDirectoryRequest,
  readHomePlaceCookie,
  readHomePlaceParam,
} from '@/lib/conditions/home-place';
import { conditionsHubTitle, parseConditionsTab, type ConditionsTab } from '@/lib/conditions/hub-query';
import { placePageDescription, resolveMountainPageCatalog } from '@/lib/mountains/mountain-page-catalog';

const TAB_DESCRIPTIONS: Record<ConditionsTab, string> = {
  stations: 'Live temperature, wind, snow, river and tide readings from stations across the Northeast.',
  places: 'Northeast mountains, rivers and coast spots, each with its forecast, live readings and webcams.',
  webcams: 'Live mountain and town webcams across the Northeast.',
  radar: 'Northeast radar, snowfall, satellite and lightning maps.',
  alerts: 'Weather alerts and avalanche bulletins in effect across the Northeast.',
};

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const params = await searchParams;
  // The layout's "· Bannquet" ending is not added on the home route, so each title spells it out.
  if (isConditionsDirectoryRequest(params, await readHomePlaceCookie())) {
    const tab = parseConditionsTab(params.tab);
    return { title: { absolute: `${conditionsHubTitle(tab)} · Bannquet` }, description: TAB_DESCRIPTIONS[tab] };
  }
  const slug = readHomePlaceParam(params.place);
  const catalog = slug ? await resolveMountainPageCatalog(slug) : null;
  if (catalog) {
    return { title: { absolute: `${catalog.name} · Bannquet` }, description: placePageDescription(catalog.name) };
  }
  return { title: { absolute: 'Bannquet · Northeast mountain weather, webcams and maps' } };
}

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