import { isPlaceStateCode } from '@/lib/places-regions';

const PRESERVE_ON_MOUNTAINS = ['state', 'q'] as const;

function first(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

/** Canonical redirect for the retired `/places` index (detail pages stay at `/places/[slug]`). */
export function placesIndexRedirectPath(search: URLSearchParams): string {
  const kind = (first(search.getAll('kind')) ?? 'all').toLowerCase();
  if (kind === 'freshwater') return fishingDirectoryPath('/fishing/freshwater', search);
  if (kind === 'saltwater') return fishingDirectoryPath('/fishing/saltwater', search);

  return mountainsDirectoryPath(search);
}

function fishingDirectoryPath(base: string, search: URLSearchParams): string {
  const out = new URLSearchParams();
  const q = first(search.getAll('q'));
  if (q) out.set('q', q.slice(0, 120));
  const state = first(search.getAll('state'));
  if (state && isPlaceStateCode(state)) out.set('state', state.toLowerCase());
  const query = out.toString();
  return query ? `${base}?${query}` : base;
}

function mountainsDirectoryPath(search: URLSearchParams): string {
  const out = new URLSearchParams();
  for (const key of PRESERVE_ON_MOUNTAINS as readonly string[]) {
    const value = first(search.getAll(key));
    if (!value) continue;
    if (key === 'state' && !isPlaceStateCode(value)) continue;
    out.set(key, key === 'q' ? value.slice(0, 120) : value.toLowerCase());
  }
  const view = first(search.getAll('view'));
  if (view === 'map') out.set('view', 'map');
  const query = out.toString();
  return query ? `/peaks?${query}` : '/peaks';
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