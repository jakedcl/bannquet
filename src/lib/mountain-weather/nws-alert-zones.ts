/** Land state prefixes in NWS UGC codes (NYZ125, VTC001, …). */
export const NWS_ALERT_LAND_STATES = ['NY', 'VT', 'NH', 'ME', 'MA', 'NJ'] as const;

/**
 * Northeast marine forecast zones on alerts and the weather map.
 * ANZ — Atlantic coastal waters (NY through ME); LOZ — Lake Ontario; LEZ — Lake Erie.
 */
export const NWS_ALERT_MARINE_ZONE_PREFIXES = ['ANZ', 'LOZ', 'LEZ'] as const;

export function isNortheastAlertUgc(code: string): boolean {
  const id = code.trim().toUpperCase();
  if (!id) return false;
  if (NWS_ALERT_LAND_STATES.some((st) => id.startsWith(st))) return true;
  return NWS_ALERT_MARINE_ZONE_PREFIXES.some((prefix) => id.startsWith(prefix));
}

/** True for land county/zone ids (NYZ…) and marine ids (ANZ…, LOZ…, LEZ…). */
export function isDrawableNwsZoneId(zoneId: string): boolean {
  const id = zoneId.trim().toUpperCase();
  if (/^[A-Z]{2}[CZ]\d+/.test(id)) return true;
  return NWS_ALERT_MARINE_ZONE_PREFIXES.some((prefix) => id.startsWith(prefix));
}

export function nwsZoneApiPath(zoneId: string): string {
  const id = zoneId.trim().toUpperCase();
  const marine = NWS_ALERT_MARINE_ZONE_PREFIXES.find((prefix) => id.startsWith(prefix));
  if (marine) return `https://api.weather.gov/zones/marine/${id}`;
  return `https://api.weather.gov/zones/forecast/${id}`;
}