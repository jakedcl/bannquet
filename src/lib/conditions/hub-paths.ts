import type { AlertsCategory } from '@/lib/conditions/alerts-category';
import type { StationsDisplayMode } from '@/lib/mountain-weather/stations-display';
import type { StationsView } from '@/lib/mountain-weather/water-stations';
import { placesKindToType, type ConditionsTab } from '@/lib/conditions/hub-query';

export const CONDITIONS_HUB_HREF = '/';

const HUB_QUERY_ORDER = ['tab', 'category', 'type', 'kind', 'state', 'region', 'view', 'display', 'where', 'q'] as const;

export function conditionsHubSearch(extra: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  const seen = new Set<string>();
  for (const key of HUB_QUERY_ORDER) {
    const value = extra[key];
    if (value == null || value === '' || value === 'all') continue;
    params.set(key, value);
    seen.add(key);
  }
  for (const [key, value] of Object.entries(extra)) {
    if (seen.has(key) || value == null || value === '' || value === 'all') continue;
    params.set(key, value);
  }
  const q = params.toString();
  return q ? `?${q}` : '';
}

export function conditionsTabHref(tab: ConditionsTab, extra: Record<string, string | undefined> = {}): string {
  const merged: Record<string, string | undefined> = { ...extra };
  if (tab === 'stations') {
    delete merged.tab;
  } else {
    merged.tab = tab;
  }
  return `${CONDITIONS_HUB_HREF}${conditionsHubSearch(merged)}`;
}

/** @deprecated Use {@link conditionsTabHref} with `tab: 'alerts' | 'radar'`. */
export function nowSubTabHref(sub: 'overview' | 'alerts' | 'radar' | 'snow', extra: Record<string, string | undefined> = {}): string {
  if (sub === 'overview') return conditionsTabHref('stations', extra);
  if (sub === 'snow') return alertsTabHref('avalanche', {});
  return conditionsTabHref(sub === 'alerts' ? 'alerts' : 'radar', extra);
}

export function alertsViewHref(view: 'all' | 'land' | 'water'): string {
  return conditionsTabHref('alerts', view === 'all' ? {} : { where: view });
}

export function alertsTabHref(
  category: AlertsCategory,
  extra: { display?: 'list' | 'map' } = {},
): string {
  return conditionsTabHref('alerts', {
    category: category === 'all' ? undefined : category,
    display: extra.display === 'map' ? 'map' : undefined,
  });
}

export const ALERTS_AVALANCHE_HREF = alertsTabHref('avalanche');

export function placesHubFilterHref(
  state: string,
  region: string,
  kind: string,
  extra: Record<string, string> = {},
): string {
  const type = placesKindToType(kind);
  return placesHubHref({
    state: state !== 'all' ? state : undefined,
    region: region !== 'all' ? region : undefined,
    type: type !== 'all' ? type : undefined,
    view: extra.view,
    q: extra.q,
  });
}

export function placesHubHref(extra: Record<string, string | undefined> = {}): string {
  const { kind, type, ...rest } = extra;
  const resolvedType =
    type
    ?? (kind && kind !== 'all' ? placesKindToType(kind) : undefined);
  return conditionsTabHref('places', {
    ...rest,
    type: resolvedType && resolvedType !== 'all' ? resolvedType : undefined,
    kind: undefined,
  });
}

export function stationsHubHref(view: StationsView, display: StationsDisplayMode): string {
  const params: Record<string, string | undefined> = {};
  if (view !== 'weather') params.kind = view;
  if (display === 'map') params.display = 'map';
  else if (display === 'cards' && view === 'cameras') params.display = 'cards';
  return conditionsTabHref('stations', params);
}

export function webcamsHubHref(display: 'list' | 'cards' | 'map'): string {
  return conditionsTabHref('webcams', {
    display: display === 'list' ? undefined : display,
  });
}

/** Stations kind switcher rows on the hub. */
export function stationsKindHref(view: StationsView, display: StationsDisplayMode = 'list'): string {
  return stationsHubHref(view, display);
}