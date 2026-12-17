import { Suspense } from 'react';
import { PlacesDirectoryMap } from '@/components/weather/PlacesDirectoryMapLazy';
import { PlacesTable } from '@/components/weather/PlacesTable';
import { loadPlaceBrowseData } from '@/lib/places-browse-data';
import { canonicalPlaceRegionFilter, isPlaceStateCode } from '@/lib/places-regions';

/** Legacy `/weather/places` body — canonical UI is `PlacesBrowseShell` at `/places`. */
export async function PlacesPageBody({
  basePath,
  view,
  state,
  region,
  kind,
}: {
  basePath: string;
  view: 'list' | 'map';
  state: string;
  region: string;
  kind: string;
}) {
  const { rows } = await loadPlaceBrowseData();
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
    <>
      {view === 'map' ? (
        <Suspense fallback={null}>
          <PlacesDirectoryMap
            rows={rows}
            initialState={effectiveState}
            initialRegion={effectiveRegion}
            initialKind={kind}
          />
        </Suspense>
      ) : (
        <Suspense fallback={null}>
          <PlacesTable rows={rows} initialState={effectiveState} initialRegion={effectiveRegion} initialKind={kind} />
        </Suspense>
      )}
    </>
  );
}

/** Reads `?view=` the same way on both pages. */
export function placesViewParam(raw: string | string[] | undefined): 'list' | 'map' {
  return (Array.isArray(raw) ? raw[0] : raw) === 'map' ? 'map' : 'list';
}

export function parsePlacesFilters(raw: {
  state?: string | string[];
  region?: string | string[];
  kind?: string | string[];
}): { state: string; region: string; kind: string } {
  const stateRaw = Array.isArray(raw.state) ? raw.state[0] : raw.state;
  const regionRaw = Array.isArray(raw.region) ? raw.region[0] : raw.region;
  const kindRaw = Array.isArray(raw.kind) ? raw.kind[0] : raw.kind;
  const state = stateRaw && isPlaceStateCode(stateRaw) ? stateRaw.toLowerCase() : 'all';
  let region = 'all';
  if (regionRaw && typeof regionRaw === 'string') {
    const canonical = canonicalPlaceRegionFilter(regionRaw);
    if (canonical) region = canonical;
  }
  const kind =
    kindRaw === 'mountain' || kindRaw === 'freshwater' || kindRaw === 'saltwater' ? kindRaw : 'all';
  return { state, region, kind };
}