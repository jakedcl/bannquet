/**
 * Legacy `/weather` hub query params → canonical home hub (`/` + `tab`).
 * Used by `/weather` redirects so bookmarks keep working without loops.
 */
export function migrateConditionsHubSearch(
  raw: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const params = new URLSearchParams();
  const first = (key: string): string | undefined => {
    const value = raw[key];
    if (value == null) return undefined;
    return Array.isArray(value) ? value[0] : value;
  };

  let tab = first('tab');
  const now = first('now');
  if (now === 'alerts') tab = 'alerts';
  else if (now === 'radar') tab = 'radar';
  else if (now === 'snow' || tab === 'snow') {
    tab = 'alerts';
    params.set('category', 'avalanche');
  } else if (tab === 'now') tab = undefined;

  if (tab && tab !== 'stations') params.set('tab', tab);

  for (const key of ['type', 'kind', 'state', 'region', 'view', 'display', 'where', 'category', 'q'] as const) {
    const value = first(key);
    if (value != null && value !== '' && value !== 'all') params.set(key, value);
  }

  return params;
}

export function migrateConditionsHubHref(
  raw: Record<string, string | string[] | undefined>,
): string {
  const q = migrateConditionsHubSearch(raw).toString();
  return q ? `/?${q}` : '/';
}