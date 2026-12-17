export function mountainsViewParam(raw: string | string[] | undefined): 'list' | 'map' {
  return (Array.isArray(raw) ? raw[0] : raw) === 'map' ? 'map' : 'list';
}

export function parseMountainsFilters(raw: {
  state?: string | string[];
  list?: string | string[];
}): { state: string; list: string } {
  const stateRaw = Array.isArray(raw.state) ? raw.state[0] : raw.state;
  const listRaw = Array.isArray(raw.list) ? raw.list[0] : raw.list;
  const state = stateRaw && /^[a-z]{2}$/i.test(stateRaw) ? stateRaw.toLowerCase() : 'all';
  const list = listRaw && listRaw !== 'all' ? listRaw : 'all';
  return { state, list };
}

export function buildMountainsFilterQuery(
  state: string,
  list: string,
  extra: Record<string, string> = {},
): string {
  const params = new URLSearchParams();
  if (state !== 'all') params.set('state', state);
  if (list !== 'all') params.set('list', list);
  for (const [key, value] of Object.entries(extra)) {
    if (value) params.set(key, value);
  }
  const q = params.toString();
  return q ? `?${q}` : '';
}