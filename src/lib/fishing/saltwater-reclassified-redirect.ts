import { freshwaterHref } from '@/lib/fishing/freshwater-states';
import { saltwaterSpotIdStateFilter } from '@/lib/fishing/saltwater-spot-id';

/**
 * Old `/fishing/saltwater/place/[id]` links for spots moved to freshwater.
 * Opens the freshwater board filtered to the same state and name when possible.
 */
export function freshwaterHrefForReclassifiedGisSpot(id: string, name: string): string | null {
  const key = id.trim();
  if (key.startsWith('shore-')) return null;
  if (!/^([a-z]{2})f-/.test(key)) return null;
  const stateFilter = saltwaterSpotIdStateFilter(key);
  const state =
    stateFilter && stateFilter !== 'all' && stateFilter !== 'ny' ? stateFilter : 'all';
  const trimmed = name.trim();
  if (!trimmed) return freshwaterHref(state, 'all');
  const base = freshwaterHref(state, 'all');
  const params = new URLSearchParams(base.includes('?') ? base.split('?')[1] : '');
  params.set('q', trimmed);
  return `/fishing/freshwater?${params.toString()}`;
}