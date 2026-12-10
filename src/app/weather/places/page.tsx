import PageWrapper from '@/components/ui/PageWrapper';
import { PageHero } from '@/components/hub/PageHero';
import { PlacesPageBody, placesViewParam } from '@/components/weather/PlacesPageBody';

export const metadata = { title: 'Mountains', alternates: { canonical: '/weather' } };

export const dynamic = 'force-dynamic';

/** The same Mountains list as `/weather`, kept so old links and bookmarks work. */
export default async function WeatherPlacesPage({ searchParams }: { searchParams: Promise<{ view?: string | string[] }> }) {
  const view = placesViewParam((await searchParams).view);
  return (
    <PageWrapper>
      <PageHero
        eyebrow="Weather"
        title="Mountains"
        subtitle="Pick a mountain for its forecast, what nearby stations are measuring, snow, and radar."
      />
      <div className="mx-auto max-w-3xl space-y-4 px-4 pb-12 pt-4">
        <PlacesPageBody basePath="/weather/places" view={view} />
      </div>
    </PageWrapper>
  );
}
