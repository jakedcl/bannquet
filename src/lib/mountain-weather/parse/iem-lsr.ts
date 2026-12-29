import { isNortheastLsrState } from '@/lib/mountain-weather/parse/iem-lsr-states';
import type { IemLsrSnowEvent } from '@/lib/mountain-weather/snow-types';

type GeoJson = {
  features?: {
    id?: string;
    properties?: Record<string, unknown>;
    geometry?: { coordinates?: number[] };
  }[];
};

/** NWS withdraws a misplaced report by re-sending it as a trace marked "Correction": not a real snowfall. */
function isRetraction(event: IemLsrSnowEvent): boolean {
  return event.magnitude !== null && event.magnitude < 0.1 && /\bcorrect(ion|ed)\b/i.test(event.remark ?? '');
}

/** Snowfall reports, newest first. IEM keeps every version of a report; only the last one sent counts. */
export function parseIemLsrSnowGeoJson(text: string): IemLsrSnowEvent[] {
  const doc = JSON.parse(text) as GeoJson;
  const latest = new Map<string, { event: IemLsrSnowEvent; product: string }>();
  for (const f of doc.features ?? []) {
    const p = f.properties ?? {};
    const typetext = String(p.typetext ?? '');
    // "SNOW/ICE DAMAGE" is downed trees and wires, not an amount of snow.
    if (!/snow/i.test(typetext) || /damage/i.test(typetext)) continue;
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lon, lat] = coords;
    const state = typeof p.state === 'string' ? p.state : null;
    if (!isNortheastLsrState(state)) continue;
    const mag = typeof p.magnitude === 'number' ? p.magnitude : Number(p.magnitude);
    const event: IemLsrSnowEvent = {
      id: String(f.id ?? `${p.valid}-${p.city}`),
      valid: String(p.valid ?? ''),
      city: typeof p.city === 'string' ? p.city : null,
      county: typeof p.county === 'string' ? p.county : null,
      state,
      lat,
      lon,
      magnitude: Number.isFinite(mag) ? mag : null,
      unit: typeof p.unit === 'string' ? p.unit : null,
      remark: typeof p.remark === 'string' ? p.remark : null,
      source: typeof p.source === 'string' && p.source.trim() ? p.source.trim() : null,
    };
    // Product ids start with their issue time, so they sort oldest to newest.
    const product = typeof p.product_id === 'string' ? p.product_id : '';
    const key = [event.valid, event.city, event.county, state, lat, lon].join('|');
    const seen = latest.get(key);
    if (!seen || product > seen.product) latest.set(key, { event, product });
  }
  return [...latest.values()]
    .map((entry) => entry.event)
    .filter((event) => !isRetraction(event))
    .sort((a, b) => Date.parse(b.valid) - Date.parse(a.valid));
}