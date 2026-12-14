import type { BackcountryApiSourceId } from './sources';

/** Null when query params are valid for this source (community needs no bbox). */
export function backcountrySourceQueryError(
  source: BackcountryApiSourceId,
  url: URL,
): string | null {
  if (source === 'community') return null;
  const bbox = url.searchParams.get('bbox');
  const zoom = Number(url.searchParams.get('zoom') ?? '0');
  if (!bbox || !Number.isFinite(zoom)) return 'bbox and zoom are required';
  return null;
}