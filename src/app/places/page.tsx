import PageWrapper from '@/components/ui/PageWrapper';
import { PlacesBrowseShell } from '@/components/weather/PlacesBrowseShell';
import { parsePlacesFilters, placesViewParam } from '@/components/weather/PlacesPageBody';
import { loadPlaceBrowseData } from '@/lib/places-browse-data';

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
  const { states, rows } = await loadPlaceBrowseData();

  let effectiveState = state;
  let effectiveRegion = region;
  const kindScoped = kind === 'all' ? rows : rows.filter((row) => row.kind === kind);
  if (effectiveState !== 'all' && !kindScoped.some((row) => row.state === effectiveState)) {
    effectiveState = 'all';
    effectiveRegion = 'all';
  }
  if (effectiveState !== 'all' && effectiveRegion !== 'all') {
    const regionIds = new Set(
      kindScoped.filter((row) => row.state === effectiveState && row.sectionId).map((row) => row.sectionId),
    );
    if (!regionIds.has(effectiveRegion)) effectiveRegion = 'all';
  }

  return (
    <PageWrapper>
      <PlacesBrowseShell
        basePath="/places"
        view={view}
        state={effectiveState}
        region={effectiveRegion}
        kind={kind}
        rows={rows}
        states={states}
      />
    </PageWrapper>
  );
}