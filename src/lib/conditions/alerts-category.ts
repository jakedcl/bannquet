import { alertWhere } from '@/lib/mountain-weather/alert-where';

/** Filters on `/?tab=alerts` — NWS lists plus avalanche center bulletins. */
export type AlertsCategory = 'all' | 'weather' | 'fishing' | 'avalanche';

export function parseAlertsCategory(raw: string | string[] | undefined): AlertsCategory {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
  if (value === 'weather' || value === 'fishing' || value === 'avalanche') return value;
  return 'all';
}

export function alertsCategoryShowsNws(category: AlertsCategory): boolean {
  return category === 'all' || category === 'weather' || category === 'fishing';
}

export function alertsCategoryShowsAvalanche(category: AlertsCategory): boolean {
  return category === 'all' || category === 'avalanche';
}

/** Marine alerts use the FISHING pill; land and “both” events count as weather. */
export function nwsAlertMatchesCategory(event: string, category: AlertsCategory): boolean {
  if (category === 'all') return true;
  if (category === 'avalanche') return false;
  const where = alertWhere(event);
  if (category === 'fishing') return where === 'Water';
  return where !== 'Water';
}