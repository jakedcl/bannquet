import PageWrapper from '@/components/ui/PageWrapper';
import { PoiBrowseShell, type PoiBrowseView } from '@/components/poi/PoiBrowseShell';
import { loadPoiBrowseRows } from '@/lib/catalog/load-poi';
import { countPoiByKind, type PoiBrowseRow } from '@/lib/poi-browse-data';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import { Notice } from '@/components/hub/Notice';
import { readPoiKind, readPoiState } from '@/lib/poi-filter-helpers';
export const dynamic = 'force-dynamic';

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

  let rows: PoiBrowseRow[] = [];
  let catalogError: string | null = null;
  try {
    rows = await loadPoiBrowseRows();
  } catch (err) {
    catalogError =
      err instanceof CatalogUnavailableError
        ? err.message
        : 'The Points of Interest list did not load. Try again in a minute.';
    rows = [];
  }
  const counts = countPoiByKind(rows);

  return (
    <PageWrapper>
      {catalogError ? <Notice tone="error">{catalogError}</Notice> : null}
      <PoiBrowseShell view={view} state={state} region={region} kind={kind} rows={rows} counts={counts} />
    </PageWrapper>
  );
}