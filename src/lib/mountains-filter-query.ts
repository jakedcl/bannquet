import { parseMountainsCategoryView, type MountainsCategoryView } from '@/lib/conditions/category-view';

export { parseMountainsCategoryView, type MountainsCategoryView };

/** @deprecated Use parseMountainsCategoryView — `list` maps to peaks, `map` stays map. */
export function mountainsViewParam(raw: string | string[] | undefined): 'list' | 'map' {
  const view = parseMountainsCategoryView(raw);
  return view === 'map' ? 'map' : 'list';
}

export function parseMountainsFilters(raw: {
  state?: string | string[];
  list?: string | string[];
  type?: string | string[];
}): { state: string; list: string; type: string } {
  const stateRaw = Array.isArray(raw.state) ? raw.state[0] : raw.state;
  const listRaw = Array.isArray(raw.list) ? raw.list[0] : raw.list;
  const typeRaw = Array.isArray(raw.type) ? raw.type[0] : raw.type;
  const state = stateRaw && /^[a-z]{2}$/i.test(stateRaw) ? stateRaw.toLowerCase() : 'all';
  const list = listRaw && listRaw !== 'all' ? listRaw : 'all';
  const type =
    typeRaw === 'summits' || typeRaw === 'valleys' || typeRaw === 'notches' ? typeRaw : 'all';
  return { state, list, type };
}

export function buildMountainsFilterQuery(
  state: string,
  list: string,
  extra: Record<string, string> = {},
  type = 'all',
): string {
  const params = new URLSearchParams();
  if (state !== 'all') params.set('state', state);
  if (list !== 'all') params.set('list', list);
  if (type !== 'all') params.set('type', type);
  for (const [key, value] of Object.entries(extra)) {
    if (value) params.set(key, value);
  }
  const q = params.toString();
  return q ? `?${q}` : '';
}

export function parseMountainsSearchQuery(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value?.slice(0, 120) ?? '';
}