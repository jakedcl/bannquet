import { placesHubHref } from '@/lib/conditions/hub-paths';
import { isPlaceStateCode } from '@/lib/places-regions';

const PRESERVE = ['state', 'q', 'view', 'region'] as const;

function first(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

/** Canonical redirect for retired directory URLs (detail pages stay on their paths). */
export function placesIndexRedirectPath(search: URLSearchParams): string {
  const kind = (first(search.getAll('kind')) ?? first(search.getAll('type')) ?? 'all').toLowerCase();
  const extra: Record<string, string | undefined> = {};

  const q = first(search.getAll('q'));
  if (q) extra.q = q.slice(0, 120);

  const state = first(search.getAll('state'));
  if (state && isPlaceStateCode(state)) extra.state = state.toLowerCase();

  const view = first(search.getAll('view'));
  if (view === 'map') extra.view = 'map';

  const region = first(search.getAll('region'));
  if (region && region !== 'all') extra.region = region;

  if (kind === 'freshwater' || kind === 'saltwater') {
    extra.type = kind;
    return placesHubHref(extra);
  }
  if (kind === 'mountain' || kind === 'mountains') {
    extra.type = 'mountains';
    return placesHubHref(extra);
  }
  return placesHubHref(extra);
}

export function placesIndexRedirectPathFromRecord(
  raw: Record<string, string | string[] | undefined>,
): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (value == null) continue;
    if (Array.isArray(value)) {
      for (const part of value) params.append(key, part);
    } else {
      params.set(key, value);
    }
  }
  return placesIndexRedirectPath(params);
}

/** `/peaks` and fishing board indexes → Places tab with the right type filter. */
export function legacyDirectoryToPlacesHub(
  base: 'mountains' | 'freshwater' | 'saltwater',
  search: URLSearchParams,
): string {
  const extra: Record<string, string | undefined> = {
    type: base === 'mountains' ? 'mountains' : base,
  };
  for (const key of PRESERVE) {
    const value = first(search.getAll(key));
    if (!value) continue;
    if (key === 'state' && !isPlaceStateCode(value)) continue;
    extra[key] = key === 'q' ? value.slice(0, 120) : value;
  }
  return placesHubHref(extra);
}