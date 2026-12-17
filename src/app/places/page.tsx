import PageWrapper from '@/components/ui/PageWrapper';
import { HubPage } from '@/components/hub/Page';
import { Switcher } from '@/components/hub/Switcher';
import { ViewOnMapLink } from '@/components/map/ViewOnMapLink';
import { PlacesPageBody, placesViewParam, parsePlacesFilters } from '@/components/weather/PlacesPageBody';

export const metadata = { title: 'Places', alternates: { canonical: '/places' } };

export const dynamic = 'force-dynamic';

export default async function PlacesPage({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string | string[];
    state?: string | string[];
    region?: string | string[];
    kind?: string | string[];
  }>;
}) {
  const raw = await searchParams;
  const view = placesViewParam(raw.view);
  const { state, region, kind } = parsePlacesFilters(raw);
  return (
    <PageWrapper>
      <HubPage
        eyebrow="Explore"
        title="Places"
        subtitle="Curated mountains, freshwater river gauges, and saltwater fishing hubs across the Northeast."
        width="4xl"
        trailing={<ViewOnMapLink mapId="weather" />}
      >
        <PlacesPageBody basePath="/places" view={view} state={state} region={region} kind={kind} />
      </HubPage>
    </PageWrapper>
  );
}