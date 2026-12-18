import PageWrapper from '@/components/ui/PageWrapper';
import { PoiBrowseShell, type PoiBrowseView } from '@/components/poi/PoiBrowseShell';
import { buildPoiBrowseRows, countPoiByKind } from '@/lib/poi-browse-data';
import { readPoiKind, readPoiState } from '@/lib/poi-filter-helpers';
export const metadata = {
  title: 'Points of Interest',
  description: 'Curated mountains, river gauges, and coast spots with linked forecasts and live readings.',
};

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function PointsOfInterestPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const view: PoiBrowseView = first(params.view) === 'map' ? 'map' : 'list';
  const state = readPoiState(first(params.state));
  const kind = readPoiKind(first(params.kind));
  const regionRaw = first(params.region)?.trim() ?? 'all';
  const region = regionRaw === 'all' || !regionRaw ? 'all' : regionRaw;

  const rows = buildPoiBrowseRows();
  const counts = countPoiByKind(rows);

  return (
    <PageWrapper>
      <PoiBrowseShell view={view} state={state} region={region} kind={kind} rows={rows} counts={counts} />
    </PageWrapper>
  );
}