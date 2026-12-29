import { conditionsTabHref } from '@/lib/conditions/hub-paths';

/**
 * Short form of an NWS alert id. The point feed gives the full `https://api.weather.gov/alerts/urn:oid:…` URL and
 * the regional feed gives only `urn:oid:…`, so both are cut to the part they share.
 */
export function alertKey(id: string): string {
  return id.replace(/^.*urn:oid:/, '');
}

/** Element id of an alert's row on the Alerts tab. */
export function alertRowId(id: string): string {
  return `alert-${alertKey(id)}`;
}

/** Alerts tab link that opens scrolled to these alerts, with each one highlighted. */
export function alertFocusHref(ids: string[]): string {
  return conditionsTabHref('alerts', { alert: ids.map(alertKey).join(',') });
}

/** Alert keys asked for by `?alert=`. */
export function parseAlertFocus(raw: string | string[] | undefined): Set<string> {
  const value = Array.isArray(raw) ? raw.join(',') : (raw ?? '');
  return new Set(value.split(',').map((part) => alertKey(part.trim())).filter(Boolean));
}
