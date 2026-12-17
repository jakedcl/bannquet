import PageWrapper from '@/components/ui/PageWrapper';
import { PlacesBrowseShell } from '@/components/weather/PlacesBrowseShell';
import { parsePlacesFilters, placesViewParam } from '@/components/weather/PlacesPageBody';
import { loadPlaceBrowseData } from '@/lib/places-browse-data';
import { isPlaceStateCode } from '@/lib/places-regions';

export const metadata = { title: 'Places', alternates: { canonical: '/places' } };

export const dynamic = 'force-dynamic';

function buildFilterQuery(
  effectiveState: string,
  effectiveRegion: string,
  kind: string,
  extra: Record<string, string>,
) {
  const params = new URLSearchParams();
  if (effectiveState !== 'all' && isPlaceStateCode(effectiveState)) params.set('state', effectiveState);
  if (effectiveRegion !== 'all') params.set('region', effectiveRegion);
  if (kind !== 'all') params.set('kind', kind);
  for (const [key, value] of Object.entries(extra)) params.set(key, value);
  const q = params.toString();
  return q ? `?${q}` : '';
}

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

  const filterQuery = (extra: Record<string, string>) =>
    buildFilterQuery(effectiveState, effectiveRegion, kind, extra);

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
        filterQuery={filterQuery}
      />
    </PageWrapper>
  );
}