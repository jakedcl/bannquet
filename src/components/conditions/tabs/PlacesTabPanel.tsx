import { Notice } from '@/components/hub/Notice';
import { PoiBrowseShell, type PoiBrowseView } from '@/components/poi/PoiBrowseShell';
import { loadPoiBrowseRows } from '@/lib/catalog/load-poi';
import { countPoiByKind, type PoiBrowseRow } from '@/lib/poi-browse-data';
import { CatalogUnavailableError } from '@/lib/catalog/load';
import { readPoiState, readPlacesTabKind } from '@/lib/conditions/hub-query';

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export async function PlacesTabPanel({
  search,
}: {
  search: Record<string, string | string[] | undefined>;
}) {
  const view: PoiBrowseView = first(search.view) === 'map' ? 'map' : 'list';
  const state = readPoiState(first(search.state));
  const kind = readPlacesTabKind(first(search.type), first(search.kind));
  const regionRaw = first(search.region)?.trim() ?? 'all';
  const region = regionRaw === 'all' || !regionRaw ? 'all' : regionRaw;

  let rows: PoiBrowseRow[] = [];
  let catalogError: string | null = null;
  try {
    rows = await loadPoiBrowseRows();
  } catch (err) {
    catalogError =
      err instanceof CatalogUnavailableError
        ? err.message
        : 'The Places list did not load. Try again in a minute.';
    rows = [];
  }
  const counts = countPoiByKind(rows);

  return (
    <>
      {catalogError ? <Notice tone="error">{catalogError}</Notice> : null}
      <PoiBrowseShell
        embedded
        hubPlaces
        view={view}
        state={state}
        region={region}
        kind={kind}
        rows={rows}
        counts={counts}
      />
    </>
  );
}